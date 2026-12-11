import { NetworkError, SolanaTxConfirmationTimeout } from "../../errors";
import { Config, getChainAPI, LATEST_BLOCKHASH_MOCK } from ".";
import { clearSharedTokenAccounts } from "./sharedTokenAccounts";
import { createKitRpcSubscriptions } from "./kitRpc";
import { tryParseAsMintAccount, tryParseAsVoteAccount } from "./account";
import { isHistoryEntry } from "../../utils";
import {
  COMPUTE_BUDGET_PROGRAM_ADDRESS,
  ComputeBudgetInstruction,
  getSetComputeUnitPriceInstructionDataDecoder,
  identifyComputeBudgetInstruction,
} from "@solana-program/compute-budget";
import { STAKE_PROGRAM_ADDRESS } from "@solana-program/stake";
import { getTransferSolInstruction } from "@solana-program/system";
import { address as toAddress, createNoopSigner } from "@solana/kit";
import {
  decodedInstructions,
  legacyTransactionBytes,
  toV0,
  transferInstruction,
} from "../../__tests__/fixtures/transactions";
import type { ParsedAccountData } from "./account/parsedAccountData";
import { decodeTransaction } from "./transaction";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";

jest.mock("./kitRpc", () => ({
  ...jest.requireActual("./kitRpc"),
  createKitRpcSubscriptions: jest.fn(),
}));

const SIGNATURE =
  "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW";
const UNKNOWN_STATUS = { result: { context: { slot: 1 }, value: [null] } };

const signatureNotifications = jest.fn();

const mockSubscriptions = (...notifications: Array<{ err: unknown }>) => {
  signatureNotifications.mockImplementation(() => ({
    subscribe: async () => ({
      async *[Symbol.asyncIterator]() {
        for (const err of notifications) {
          yield { context: { slot: 1n }, value: err };
        }
        await new Promise<never>(() => {});
      },
    }),
  }));
  jest.mocked(createKitRpcSubscriptions).mockReturnValue({
    signatureNotifications,
  } as unknown as ReturnType<typeof createKitRpcSubscriptions>);
};

const subscribedSignatures = () =>
  signatureNotifications.mock.calls.map(([signature]) => signature);

const FAKE_CONFIG: Config = { endpoint: "http://fake-endpoint.com" };
const FIRST_STAKE_ACCOUNT = "FirstStakeAccountPubkey11111111111111111111";
const SECOND_STAKE_ACCOUNT = "SecondStakeAccountPubkey1111111111111111111";
const stakeAccount = (pubkey: string) => ({
  pubkey,
  account: {
    lamports: 1000,
    owner: STAKE_PROGRAM_ADDRESS,
    executable: false,
    rentEpoch: 0,
    space: 200,
    data: { program: "stake", parsed: { type: "uninitialized" }, space: 200 },
  },
});
const rpcJson = (payload: Record<string, unknown>) =>
  HttpResponse.json({ jsonrpc: "2.0", id: 1, ...payload });

const rejection = (data: Record<string, unknown>) => ({
  error: {
    code: -32002,
    message: "Transaction simulation failed: insufficient lamports",
    data: { accounts: null, unitsConsumed: 0, returnData: null, ...data },
  },
});

describe("index", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getChainAPI", () => {
    describe("sendRawTransaction", () => {
      const mockServer = setupServer();
      const requests: Array<{ method: string; params: unknown[] }> = [];
      const EXPIRY = { blockhash: LATEST_BLOCKHASH_MOCK, lastValidBlockHeight: 1000 };
      const TRANSACTION = Buffer.from("transaction");

      const answerWith = (answers: Record<string, Record<string, unknown>>) =>
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
            const { id, method, params } = (await request.json()) as {
              id: string;
              method: string;
              params: unknown[];
            };
            requests.push({ method, params });
            return rpcJson({ id, ...answers[method] });
          }),
        );

      beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
      beforeEach(() => {
        requests.length = 0;
        mockSubscriptions({ err: null });
      });
      afterEach(async () => {
        await new Promise(resolve => setTimeout(resolve, 25));
        mockServer.resetHandlers();
      });
      afterAll(() => mockServer.close());

      it("closes the notification stream once the first notification is read", async () => {
        const close = jest.fn().mockResolvedValue({ done: true, value: undefined });
        signatureNotifications.mockImplementation(() => ({
          subscribe: async () => ({
            [Symbol.asyncIterator]: () => ({
              next: async () => ({
                done: false,
                value: { context: { slot: 1n }, value: { err: null } },
              }),
              return: close,
            }),
          }),
        }));
        answerWith({
          sendTransaction: { result: SIGNATURE },
          getSignatureStatuses: UNKNOWN_STATUS,
        });

        await getChainAPI(FAKE_CONFIG).sendRawTransaction(TRANSACTION, EXPIRY);

        expect(close).toHaveBeenCalledTimes(1);
      });

      it("sends the base64 transaction with a confirmed preflight and returns its signature", async () => {
        answerWith({
          sendTransaction: { result: SIGNATURE },
          getSignatureStatuses: UNKNOWN_STATUS,
        });

        const signature = await getChainAPI(FAKE_CONFIG).sendRawTransaction(TRANSACTION, EXPIRY);

        expect(signature).toEqual(SIGNATURE);
        expect(requests.find(({ method }) => method === "sendTransaction")).toEqual({
          method: "sendTransaction",
          params: [
            TRANSACTION.toString("base64"),
            { encoding: "base64", preflightCommitment: "confirmed" },
          ],
        });
      });

      it("confirms the transaction through a websocket derived from the endpoint", async () => {
        answerWith({
          sendTransaction: { result: SIGNATURE },
          getSignatureStatuses: UNKNOWN_STATUS,
        });

        await getChainAPI(FAKE_CONFIG).sendRawTransaction(TRANSACTION, EXPIRY);

        expect(createKitRpcSubscriptions).toHaveBeenCalledWith(FAKE_CONFIG.endpoint);
        expect(subscribedSignatures()).toEqual([SIGNATURE]);
      });

      it("reads the block height limit from the node when the caller gives none", async () => {
        answerWith({
          sendTransaction: { result: SIGNATURE },
          getLatestBlockhash: { result: { context: { slot: 1 }, value: EXPIRY } },
          getSignatureStatuses: UNKNOWN_STATUS,
        });

        await getChainAPI(FAKE_CONFIG).sendRawTransaction(TRANSACTION);

        const sentBeforeConfirming = requests
          .map(({ method }) => method)
          .filter(method => method === "sendTransaction" || method === "getLatestBlockhash");
        expect(sentBeforeConfirming).toEqual(["sendTransaction", "getLatestBlockhash"]);
      });

      it("rejects with the on-chain error of a transaction that failed", async () => {
        mockSubscriptions({ err: { InstructionError: [0, "Custom"] } });
        answerWith({
          sendTransaction: { result: SIGNATURE },
          getSignatureStatuses: UNKNOWN_STATUS,
        });

        const error = await getChainAPI(FAKE_CONFIG)
          .sendRawTransaction(TRANSACTION, EXPIRY)
          .catch((e: unknown) => e);

        expect(error).toBeInstanceOf(NetworkError);
        expect(error).toMatchObject({ message: expect.stringContaining(SIGNATURE) });
      });

      describe("when the websocket never notifies", () => {
        beforeEach(() => mockSubscriptions());

        it("keeps a confirmation timeout intact, for the caller to tell it from a rejection", async () => {
          answerWith({
            sendTransaction: { result: SIGNATURE },
            getSignatureStatuses: UNKNOWN_STATUS,
            getBlockHeight: { result: EXPIRY.lastValidBlockHeight + 1 },
          });

          await expect(
            getChainAPI(FAKE_CONFIG).sendRawTransaction(TRANSACTION, EXPIRY),
          ).rejects.toBeInstanceOf(SolanaTxConfirmationTimeout);
        });

        it("returns the signature when the history shows the transaction landed", async () => {
          answerWith({
            sendTransaction: { result: SIGNATURE },
            getSignatureStatuses: {
              result: {
                context: { slot: 1 },
                value: [
                  { slot: 1, confirmations: null, err: null, confirmationStatus: "finalized" },
                ],
              },
            },
            getBlockHeight: { result: EXPIRY.lastValidBlockHeight + 1 },
          });

          await expect(
            getChainAPI(FAKE_CONFIG).sendRawTransaction(TRANSACTION, EXPIRY),
          ).resolves.toEqual(SIGNATURE);
        });
      });

      describe("when the node rejects the transaction at preflight", () => {
        it.each([
          ["with", ["Program 11111111111111111111111111111111 failed: insufficient lamports"]],
          ["without", undefined],
        ])(
          "keeps the rejection reason %s logs, and neither subscribes nor waits",
          async (_n, logs) => {
            answerWith({
              sendTransaction: rejection({
                err: { InstructionError: [0, { Custom: 1 }] },
                logs: logs ?? null,
              }),
            });

            const error = await getChainAPI(FAKE_CONFIG)
              .sendRawTransaction(TRANSACTION, EXPIRY)
              .catch((e: unknown) => e);

            expect(error).toBeInstanceOf(NetworkError);
            expect(error).toMatchObject({
              message: "Transaction simulation failed: insufficient lamports",
              logs,
            });
            expect(requests.map(({ method }) => method)).toEqual(["sendTransaction"]);
            expect(createKitRpcSubscriptions).not.toHaveBeenCalled();
          },
        );

        it("keeps the reason of the node when it gives no error to explain it", async () => {
          answerWith({ sendTransaction: rejection({ logs: null }) });

          await expect(
            getChainAPI(FAKE_CONFIG).sendRawTransaction(TRANSACTION, EXPIRY),
          ).rejects.toMatchObject({
            message: "Transaction simulation failed: insufficient lamports",
          });
        });

        it("keeps the reason of the node when it gives no data at all", async () => {
          answerWith({
            sendTransaction: {
              error: {
                code: -32002,
                message: "Transaction simulation failed: blockhash not found",
              },
            },
          });

          await expect(
            getChainAPI(FAKE_CONFIG).sendRawTransaction(TRANSACTION, EXPIRY),
          ).rejects.toMatchObject({
            message: "Transaction simulation failed: blockhash not found",
          });
        });
      });
    });

    describe("simulation", () => {
      const mockServer = setupServer();
      const requests: Array<{ method: string; params: unknown[] }> = [];
      const payer = "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE";
      const transaction = toV0(
        legacyTransactionBytes({
          payer,
          blockhash: "EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3",
          instructions: [transferInstruction(payer, payer, 0n)],
        }),
      );

      const answerWith = (result: Record<string, unknown>) =>
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
            const { id, method, params } = (await request.json()) as {
              id: string;
              method: string;
              params: unknown[];
            };
            requests.push({ method, params });
            return rpcJson({ id, ...result });
          }),
        );

      beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
      beforeEach(() => {
        requests.length = 0;
      });
      afterEach(() => mockServer.resetHandlers());
      afterAll(() => mockServer.close());

      it("sends the serialized transaction in base64 with the verification options", async () => {
        answerWith({ result: { context: { slot: 5 }, value: { err: null, logs: [] } } });

        await getChainAPI(FAKE_CONFIG).simulateTransaction(transaction, {
          sigVerify: true,
          replaceRecentBlockhash: false,
          commitment: "confirmed",
        });

        expect(requests).toEqual([
          {
            method: "simulateTransaction",
            params: [
              Buffer.from(transaction).toString("base64"),
              {
                commitment: "confirmed",
                encoding: "base64",
                replaceRecentBlockhash: false,
                sigVerify: true,
              },
            ],
          },
        ]);
      });

      it("returns the slot, the compute units and the return data as plain values", async () => {
        const returnData = {
          programId: "11111111111111111111111111111111",
          data: ["AQ==", "base64"],
        };
        answerWith({
          result: {
            context: { slot: 5 },
            value: { err: null, logs: ["log"], unitsConsumed: 450, returnData },
          },
        });

        const result = await getChainAPI(FAKE_CONFIG).simulateTransaction(transaction, {
          sigVerify: false,
          replaceRecentBlockhash: true,
        });

        expect(result).toEqual({
          context: { slot: 5 },
          value: { err: null, logs: ["log"], unitsConsumed: 450, returnData },
        });
      });

      it("returns the transaction error with number fields", async () => {
        answerWith({
          result: {
            context: { slot: 5 },
            value: { err: { InstructionError: [0, { Custom: 1 }] }, logs: null },
          },
        });

        const result = await getChainAPI(FAKE_CONFIG).simulateTransaction(transaction, {
          sigVerify: false,
          replaceRecentBlockhash: true,
        });

        expect(result.value.err).toEqual({ InstructionError: [0, { Custom: 1 }] });
      });

      it("maps a failing request to a NetworkError", async () => {
        answerWith({ error: { code: -32602, message: "Invalid param: WrongSize" } });

        await expect(
          getChainAPI(FAKE_CONFIG).simulateTransaction(transaction, {
            sigVerify: false,
            replaceRecentBlockhash: true,
          }),
        ).rejects.toBeInstanceOf(NetworkError);
      });

      it("simulates with a zero price instruction, whose compute units the signed transaction spends too", async () => {
        answerWith({
          result: { context: { slot: 5 }, value: { err: null, logs: [], unitsConsumed: 450 } },
        });

        const units = await getChainAPI(FAKE_CONFIG).getSimulationComputeUnits(
          [
            getTransferSolInstruction({
              source: createNoopSigner(toAddress(payer)),
              destination: toAddress(payer),
              amount: 0,
            }),
          ],
          payer,
        );

        const prices = decodedInstructions(Buffer.from(requests[0].params[0] as string, "base64"))
          .filter(
            ix =>
              ix.programAddress === COMPUTE_BUDGET_PROGRAM_ADDRESS &&
              identifyComputeBudgetInstruction(ix) === ComputeBudgetInstruction.SetComputeUnitPrice,
          )
          .map(ix => getSetComputeUnitPriceInstructionDataDecoder().decode(ix.data).microLamports);
        expect(prices).toEqual([0n]);
        expect(units).toBe(450);
      });
    });

    describe("account bytes", () => {
      const mockServer = setupServer();
      const requests: Array<{ method: string; params: unknown[] }> = [];
      const ADDRESS = "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE";

      const answerWith = (value: unknown) =>
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
            const { id, method, params } = (await request.json()) as {
              id: string;
              method: string;
              params: unknown[];
            };
            requests.push({ method, params });
            return rpcJson({ id, result: { context: { slot: 1 }, value } });
          }),
        );

      beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
      beforeEach(() => {
        requests.length = 0;
      });
      afterEach(() => mockServer.resetHandlers());
      afterAll(() => mockServer.close());

      it("reads the raw bytes of an account with the base64 encoding", async () => {
        answerWith({
          data: [Buffer.from([1, 2, 3, 250]).toString("base64"), "base64"],
          executable: false,
          lamports: 1,
          owner: ADDRESS,
          rentEpoch: 0,
          space: 4,
        });

        const bytes = await getChainAPI(FAKE_CONFIG).getAccountBytes(ADDRESS);

        expect(bytes).toEqual(new Uint8Array([1, 2, 3, 250]));
        expect(requests).toEqual([
          {
            method: "getAccountInfo",
            params: [ADDRESS, { commitment: "confirmed", encoding: "base64" }],
          },
        ]);
      });

      it("returns null for an account that does not exist", async () => {
        answerWith(null);

        expect(await getChainAPI(FAKE_CONFIG).getAccountBytes(ADDRESS)).toBeNull();
      });
    });

    describe("token accounts by owner", () => {
      const OWNER = "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM";
      const mockServer = setupServer();
      const requests: Array<{ method: string; params: unknown[] }> = [];

      let sendFails = false;

      beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
      beforeEach(() => {
        clearSharedTokenAccounts();
        requests.length = 0;
        sendFails = false;
        mockSubscriptions({ err: null });
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
            const { id, method, params } = (await request.json()) as {
              id: string;
              method: string;
              params: unknown[];
            };
            requests.push({ method, params });
            if (method === "sendTransaction") {
              return sendFails
                ? rpcJson({ id, error: { code: -32603, message: "rpc down" } })
                : rpcJson({ id, result: SIGNATURE });
            }
            if (method === "getSignatureStatuses") {
              return rpcJson({
                id,
                result: {
                  context: { slot: 1 },
                  value: [
                    { slot: 1, confirmations: null, err: null, confirmationStatus: "confirmed" },
                  ],
                },
              });
            }
            return rpcJson({ id, result: { context: { slot: 1 }, value: [] } });
          }),
        );
      });
      afterEach(() => mockServer.resetHandlers());
      afterAll(() => mockServer.close());

      const programsRead = () =>
        requests
          .filter(({ method }) => method === "getTokenAccountsByOwner")
          .map(({ params }) => (params[1] as { programId: string }).programId);

      const tokenAccount = {
        account: {
          data: {
            parsed: {
              info: {
                isNative: false,
                mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
                owner: OWNER,
                state: "initialized",
                tokenAmount: { amount: "5000000", decimals: 6, uiAmount: 5, uiAmountString: "5" },
              },
              type: "account",
            },
            program: "spl-token",
            space: 165,
          },
          executable: false,
          lamports: 2_039_280,
          owner: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
          space: 165,
        },
        pubkey: "BwhZU7ufcbevBa2GfYjgS7Lf98rB8irdqAD8iZRAK6yt",
      };

      it("reads the parsed token accounts of an owner with number fields", async () => {
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
            const { id, method, params } = (await request.json()) as {
              id: string;
              method: string;
              params: unknown[];
            };
            requests.push({ method, params });
            return rpcJson({ id, result: { context: { slot: 77 }, value: [tokenAccount] } });
          }),
        );

        const result = await getChainAPI(FAKE_CONFIG).getParsedTokenAccountsByOwner(OWNER);

        expect(result).toEqual({
          context: { slot: 77 },
          value: [
            {
              pubkey: tokenAccount.pubkey,
              account: {
                data: tokenAccount.account.data,
                executable: false,
                lamports: 2_039_280,
                owner: tokenAccount.account.owner,
              },
            },
          ],
        });
        expect(requests).toEqual([
          {
            method: "getTokenAccountsByOwner",
            params: [
              OWNER,
              { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
              { commitment: "confirmed", encoding: "jsonParsed" },
            ],
          },
        ]);
      });

      describe.each([
        ["development", "test"],
        ["production", "production"],
      ])("with the %s formatting of Kit errors", (_name, nodeEnv) => {
        const initialNodeEnv = process.env.NODE_ENV;
        beforeEach(() => {
          process.env.NODE_ENV = nodeEnv;
        });
        afterEach(() => {
          process.env.NODE_ENV = initialNodeEnv;
        });

        const failOnceThenRead = (error: { code: number; message: string }) => {
          let attempts = 0;
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
              const { id, method, params } = (await request.json()) as {
                id: string;
                method: string;
                params: unknown[];
              };
              requests.push({ method, params });
              attempts += 1;
              return attempts === 1
                ? rpcJson({ id, error })
                : rpcJson({ id, result: { context: { slot: 5 }, value: [] } });
            }),
          );
        };

        it.each([
          [
            "long term storage is unreachable",
            { code: -32019, message: "Failed to query long-term storage; please try again" },
          ],
          ["the proxy rate limits", { code: -32603, message: "Upstream returned 429" }],
        ])("retries when %s", async (_reason, error) => {
          failOnceThenRead(error);

          const result = await getChainAPI({
            ...FAKE_CONFIG,
            retryDelayMs: 1,
          }).getParsedTokenAccountsByOwner(OWNER);

          expect(result).toEqual({ context: { slot: 5 }, value: [] });
          expect(requests).toHaveLength(2);
        });

        it("does not retry another error", async () => {
          failOnceThenRead({ code: -32603, message: "Node is unhealthy" });

          const error = await getChainAPI({ ...FAKE_CONFIG, retryDelayMs: 1 })
            .getParsedTokenAccountsByOwner(OWNER)
            .catch((e: unknown) => e);

          expect(error).toBeInstanceOf(NetworkError);
          expect((error as NetworkError).message).toContain("Node is unhealthy");
          expect(requests).toHaveLength(1);
        });
      });

      it("reads each token program once per sync, across ChainAPI instances", async () => {
        for (let i = 0; i < 3; i++) {
          const api = getChainAPI(FAKE_CONFIG);
          await Promise.all([
            api.getParsedTokenAccountsByOwner(OWNER),
            api.getParsedToken2022AccountsByOwner(OWNER),
          ]);
        }

        expect(programsRead()).toEqual([
          "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
          "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
        ]);
      });

      it.each([
        ["lands", false],
        ["fails", true],
      ])("reads them again after a broadcast that %s", async (_outcome, fails) => {
        sendFails = fails;
        const api = getChainAPI(FAKE_CONFIG);
        await api.getParsedTokenAccountsByOwner(OWNER);

        await api
          .sendRawTransaction(Buffer.alloc(0), { blockhash: "b", lastValidBlockHeight: 1 })
          .catch(() => undefined);
        await api.getParsedTokenAccountsByOwner(OWNER);

        expect(programsRead()).toHaveLength(2);
      });
    });

    describe("reads through the Kit rpc", () => {
      const mockServer = setupServer();
      const requests: Array<{ method: string; params: unknown[] }> = [];
      const answer = (result: unknown) => {
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
            const { id, method, params } = (await request.json()) as {
              id: string;
              method: string;
              params: unknown[];
            };
            requests.push({ method, params });
            return rpcJson({ id, result });
          }),
        );
      };

      beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
      beforeEach(() => {
        requests.length = 0;
      });
      afterEach(() => mockServer.resetHandlers());
      afterAll(() => mockServer.close());

      it("reads the balance as a number at the confirmed commitment", async () => {
        answer({ context: { slot: 1 }, value: 1_500_000_000 });

        const balance = await getChainAPI(FAKE_CONFIG).getBalance(
          "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE",
        );

        expect(balance).toEqual(1_500_000_000);
        expect(requests).toEqual([
          {
            method: "getBalance",
            params: ["7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE", { commitment: "confirmed" }],
          },
        ]);
      });

      it.each([
        [undefined, [{ commitment: "confirmed" }]],
        ["finalized", []],
      ] as const)(
        "reads the latest blockhash with a number height for the commitment %s",
        async (commitment, sentParams) => {
          answer({
            context: { slot: 1 },
            value: { blockhash: LATEST_BLOCKHASH_MOCK, lastValidBlockHeight: 280064048 },
          });

          const latest = await getChainAPI(FAKE_CONFIG).getLatestBlockhash(commitment);

          expect(latest).toEqual({
            blockhash: LATEST_BLOCKHASH_MOCK,
            lastValidBlockHeight: 280064048,
          });
          expect(requests).toEqual([{ method: "getLatestBlockhash", params: sentParams }]);
        },
      );

      it.each([
        [undefined, [{ commitment: "confirmed" }]],
        ["finalized", []],
      ] as const)(
        "reads the latest blockhash with its slot as a number for the commitment %s",
        async (commitment, sentParams) => {
          answer({
            context: { slot: 5_000_000_000 },
            value: { blockhash: LATEST_BLOCKHASH_MOCK, lastValidBlockHeight: 280064048 },
          });

          const latest = await getChainAPI(FAKE_CONFIG).getLatestBlockhashAndContext(commitment);

          expect(latest).toEqual({
            context: { slot: 5_000_000_000 },
            value: { blockhash: LATEST_BLOCKHASH_MOCK, lastValidBlockHeight: 280064048 },
          });
          expect(requests).toEqual([{ method: "getLatestBlockhash", params: sentParams }]);
        },
      );

      it("maps an RPC error on the latest blockhash with its context to a NetworkError", async () => {
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
            const { id } = (await request.json()) as { id: string };
            return rpcJson({ id, error: { code: -32005, message: "Node is unhealthy" } });
          }),
        );

        await expect(
          getChainAPI(FAKE_CONFIG).getLatestBlockhashAndContext(),
        ).rejects.toBeInstanceOf(NetworkError);
      });

      it.each([
        [1_700_000_000, 1_700_000_000],
        [null, null],
      ])("reads the time of a block answered as %s", async (answered, expected) => {
        answer(answered);

        const blockTime = await getChainAPI(FAKE_CONFIG).getBlockTime(250_000_000);

        expect(blockTime).toEqual(expected);
        expect(requests).toEqual([{ method: "getBlockTime", params: [250_000_000] }]);
      });

      it("maps an RPC error on the time of a block to a NetworkError", async () => {
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
            const { id } = (await request.json()) as { id: string };
            return rpcJson({
              id,
              error: { code: -32004, message: "Block not available for slot 250000000" },
            });
          }),
        );

        const error = await getChainAPI(FAKE_CONFIG)
          .getBlockTime(250_000_000)
          .catch((e: unknown) => e);

        expect(error).toBeInstanceOf(NetworkError);
        expect(error).toMatchObject({ message: expect.stringContaining("250000000") });
      });

      it("tells whether a blockhash is still valid", async () => {
        answer({ context: { slot: 1 }, value: false });

        const valid = await getChainAPI(FAKE_CONFIG).isBlockhashValid(
          LATEST_BLOCKHASH_MOCK,
          "processed",
        );

        expect(valid).toEqual(false);
        expect(requests).toEqual([
          {
            method: "isBlockhashValid",
            params: [LATEST_BLOCKHASH_MOCK, { commitment: "processed" }],
          },
        ]);
      });

      it("reads the rent exemption for a data length", async () => {
        answer(890880);

        const rent = await getChainAPI(FAKE_CONFIG).getMinimumBalanceForRentExemption(0);

        expect(rent).toEqual(890880);
        expect(requests).toEqual([
          { method: "getMinimumBalanceForRentExemption", params: [0, { commitment: "confirmed" }] },
        ]);
      });

      it("reads the rent exemption of a base token account", async () => {
        answer(2039280);

        const rent = await getChainAPI(FAKE_CONFIG).getAssocTokenAccMinNativeBalance();

        expect(rent).toEqual(2039280);
        expect(requests).toEqual([
          {
            method: "getMinimumBalanceForRentExemption",
            params: [165, { commitment: "confirmed" }],
          },
        ]);
      });

      it("reads the stake minimum delegation", async () => {
        answer({ context: { slot: 1 }, value: 1_000_000_000 });

        const minimum = await getChainAPI(FAKE_CONFIG).getStakeMinimumDelegation();

        expect(minimum).toEqual(1_000_000_000);
        expect(requests).toEqual([
          { method: "getStakeMinimumDelegation", params: [{ commitment: "confirmed" }] },
        ]);
      });

      it.each([
        [6, { transactionCount: 6 }],
        [null, {}],
      ])("reads the epoch info with a transaction count of %s", async (transactionCount, extra) => {
        answer({
          absoluteSlot: 1000,
          blockHeight: 900,
          epoch: 3,
          slotIndex: 40,
          slotsInEpoch: 432000,
          transactionCount,
        });

        const info = await getChainAPI(FAKE_CONFIG).getEpochInfo();

        expect(info).toEqual({
          absoluteSlot: 1000,
          blockHeight: 900,
          epoch: 3,
          slotIndex: 40,
          slotsInEpoch: 432000,
          ...extra,
        });
        expect(requests).toEqual([
          { method: "getEpochInfo", params: [{ commitment: "confirmed" }] },
        ]);
      });

      it("reads the recent prioritization fees of the accounts as numbers", async () => {
        answer([
          { slot: 10, prioritizationFee: 0 },
          { slot: 11, prioritizationFee: 2500 },
        ]);

        const fees = await getChainAPI(FAKE_CONFIG).getRecentPrioritizationFees([
          "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE",
        ]);

        expect(fees).toEqual([
          { slot: 10, prioritizationFee: 0 },
          { slot: 11, prioritizationFee: 2500 },
        ]);
        expect(requests).toEqual([
          {
            method: "getRecentPrioritizationFees",
            params: [["7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE"]],
          },
        ]);
      });

      it("reads the current vote accounts with a number stake", async () => {
        answer({
          current: [
            {
              activatedStake: 4_000_000_000,
              commission: 7,
              epochCredits: [[1, 2, 1]],
              epochVoteAccount: true,
              lastVote: 99,
              nodePubkey: "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE",
              rootSlot: 98,
              votePubkey: "GE6atKoWiQ2pt3zL7N13pjNHjdLVys8LinG8qeJLcAiL",
            },
          ],
          delinquent: [],
        });

        const voteAccounts = await getChainAPI(FAKE_CONFIG).getVoteAccounts();

        expect(voteAccounts).toEqual({
          current: [
            {
              activatedStake: 4_000_000_000,
              commission: 7,
              votePubkey: "GE6atKoWiQ2pt3zL7N13pjNHjdLVys8LinG8qeJLcAiL",
            },
          ],
        });
        expect(requests).toEqual([
          { method: "getVoteAccounts", params: [{ commitment: "confirmed" }] },
        ]);
      });

      describe("signatures", () => {
        const address = "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE";
        const first = "5Et9TMD3YMTXAJWnraSe8Tgf5SaV5TbsFNXqZeD83d1";

        it("reads the signatures of an address as numbers at the confirmed commitment", async () => {
          answer([
            {
              blockTime: 1_700_000_000,
              confirmationStatus: "finalized",
              err: { InstructionError: [0, { Custom: 6001 }] },
              memo: null,
              signature: first,
              slot: 300,
            },
            { blockTime: null, err: null, memo: "[5] hello", signature: "sig2", slot: 299 },
          ]);

          const signatures = await getChainAPI(FAKE_CONFIG).getSignaturesForAddress(address, {
            before: "before-sig",
            limit: 2,
            minContextSlot: 10,
            until: "until-sig",
          });

          expect(signatures).toEqual([
            {
              blockTime: 1_700_000_000,
              confirmationStatus: "finalized",
              err: { InstructionError: [0, { Custom: 6001 }] },
              memo: null,
              signature: first,
              slot: 300,
            },
            { blockTime: null, err: null, memo: "[5] hello", signature: "sig2", slot: 299 },
          ]);
          expect(requests).toEqual([
            {
              method: "getSignaturesForAddress",
              params: [
                address,
                {
                  before: "before-sig",
                  commitment: "confirmed",
                  limit: 2,
                  minContextSlot: 10,
                  until: "until-sig",
                },
              ],
            },
          ]);
        });

        it("reads an address the node has no history for as no signature", async () => {
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, () =>
              rpcJson({
                id: "0",
                error: { code: -32020, message: "Transaction history is not available" },
              }),
            ),
          );

          const signatures = await getChainAPI(FAKE_CONFIG).getSignaturesForAddress(address);

          expect(signatures).toEqual([]);
        });

        it("maps another RPC error to a NetworkError", async () => {
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, () =>
              rpcJson({ id: "0", error: { code: -32603, message: "Node is unhealthy" } }),
            ),
          );

          const error = await getChainAPI({ ...FAKE_CONFIG, retries: 0 })
            .getSignaturesForAddress(address)
            .catch((e: unknown) => e);

          expect(error).toBeInstanceOf(NetworkError);
        });
      });

      describe("parsed transactions", () => {
        const first = "5Et9TMD3YMTXAJWnraSe8Tgf5SaV5TbsFNXqZeD83d1";
        const second = "3Wga6r7yBhshmEnNwTScK1GsAyE5ZkoV6TiheQAhEs6D";
        const transaction = (signature: string) => ({
          meta: { err: null, fee: 5000, postBalances: [1], preBalances: [2] },
          transaction: {
            message: { accountKeys: [{ pubkey: "payer" }], instructions: [] },
            signatures: [signature],
          },
        });
        const batches: Array<Array<{ id: string; method: string; params: unknown[] }>> = [];

        beforeEach(() => {
          batches.length = 0;
        });

        const answerBatch = (reply: (batch: Array<{ id: string }>) => unknown) =>
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
              const batch = (await request.json()) as Array<{
                id: string;
                method: string;
                params: unknown[];
              }>;
              batches.push(batch);
              return HttpResponse.json(reply(batch) as never);
            }),
          );

        it("reads the transactions in one batch request, paired by id when the node reorders them", async () => {
          answerBatch(batch =>
            [...batch].reverse().map(({ id }) => ({
              id,
              jsonrpc: "2.0",
              result: transaction(id === "0" ? first : second),
            })),
          );

          const result = await getChainAPI(FAKE_CONFIG).getParsedTransactions([first, second]);

          expect(result).toEqual([transaction(first), transaction(second)]);
          expect(batches).toHaveLength(1);
          expect(batches[0].map(({ method, params }) => ({ method, params }))).toEqual(
            [first, second].map(signature => ({
              method: "getTransaction",
              params: [
                signature,
                {
                  commitment: "confirmed",
                  encoding: "jsonParsed",
                  maxSupportedTransactionVersion: 1,
                },
              ],
            })),
          );
        });

        it("reads an unknown transaction as null", async () => {
          answerBatch(batch => batch.map(({ id }) => ({ id, jsonrpc: "2.0", result: null })));

          const result = await getChainAPI(FAKE_CONFIG).getParsedTransactions([first]);

          expect(result).toEqual([null]);
        });

        it("sends no request for no signature", async () => {
          answerBatch(() => []);

          const result = await getChainAPI(FAKE_CONFIG).getParsedTransactions([]);

          expect(result).toEqual([]);
          expect(batches).toEqual([]);
        });

        it("refuses a batch where one transaction failed rather than reading it as unknown", async () => {
          answerBatch(batch =>
            batch.map(({ id }) => ({
              id,
              jsonrpc: "2.0",
              ...(id === "1"
                ? { error: { code: -32009, message: "Slot was skipped" } }
                : { result: transaction(first) }),
            })),
          );

          const error = await getChainAPI(FAKE_CONFIG)
            .getParsedTransactions([first, second])
            .catch((e: unknown) => e);

          expect(error).toBeInstanceOf(NetworkError);
          expect((error as NetworkError).message).toContain(second);
        });

        it.each([
          [
            "omits the response of one signature",
            (id: string) => (id === "1" ? [] : [{ id, result: null }]),
          ],
          ["answers a signature without a result", (id: string) => [{ id }]],
        ])(
          "refuses a batch where the node %s rather than reading it as unknown",
          async (_n, entries) => {
            answerBatch(batch =>
              batch.flatMap(({ id }) =>
                entries(id).map(entry => ({
                  jsonrpc: "2.0",
                  ...entry,
                  ...(id === "0" ? { result: transaction(first) } : {}),
                })),
              ),
            );

            const error = await getChainAPI(FAKE_CONFIG)
              .getParsedTransactions([first, second])
              .catch((e: unknown) => e);

            expect(error).toBeInstanceOf(NetworkError);
            expect((error as NetworkError).message).toContain(`missing responses for ${second}`);
          },
        );

        it("refuses a batch-level failure", async () => {
          answerBatch(() => ({ id: null, jsonrpc: "2.0", error: { code: -32601 } }));

          const error = await getChainAPI(FAKE_CONFIG)
            .getParsedTransactions([first])
            .catch((e: unknown) => e);

          expect(error).toBeInstanceOf(NetworkError);
          expect((error as NetworkError).message).toContain("batch failed");
        });
      });

      describe("fees and rewards", () => {
        const payer = "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE";
        const message = decodeTransaction(
          toV0(
            legacyTransactionBytes({
              payer,
              blockhash: LATEST_BLOCKHASH_MOCK,
              instructions: [
                transferInstruction(payer, "GE6atKoWiQ2pt3zL7N13pjNHjdLVys8LinG8qeJLcAiL", 1n),
              ],
            }),
          ),
        ).messageBytes;

        it.each([
          ["a number", 5000, 5000],
          ["null when the blockhash is unknown", null, null],
        ])("reads the fee of a message as %s", async (_name, value, expected) => {
          answer({ context: { slot: 1 }, value });

          const fee = await getChainAPI(FAKE_CONFIG).getFeeForMessage(message);

          expect(fee).toEqual(expected);
          expect(requests).toEqual([
            {
              method: "getFeeForMessage",
              params: [Buffer.from(message).toString("base64"), { commitment: "confirmed" }],
            },
          ]);
        });

        it("reads inflation rewards as numbers, keeping the addresses without reward as null", async () => {
          const rewarded = "GE6atKoWiQ2pt3zL7N13pjNHjdLVys8LinG8qeJLcAiL";
          const other = "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE";
          answer([
            {
              amount: 2_500_000,
              commission: null,
              effectiveSlot: 432_000,
              epoch: 880,
              postBalance: 1_002_500_000,
            },
            null,
          ]);

          const rewards = await getChainAPI(FAKE_CONFIG).getInflationReward([rewarded, other]);

          expect(rewards).toEqual([
            {
              amount: 2_500_000,
              commission: null,
              effectiveSlot: 432_000,
              epoch: 880,
              postBalance: 1_002_500_000,
            },
            null,
          ]);
          expect(requests).toEqual([
            {
              method: "getInflationReward",
              params: [[rewarded, other], { commitment: "confirmed" }],
            },
          ]);
        });
      });

      describe("accounts", () => {
        const mint = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
        const mintAccount = {
          data: {
            parsed: {
              info: {
                decimals: 6,
                freezeAuthority: null,
                isInitialized: true,
                mintAuthority: null,
                supply: "1000",
              },
              type: "mint",
            },
            program: "spl-token",
            space: 82,
          },
          executable: false,
          lamports: 1_461_600,
          owner: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
          space: 82,
        };
        const expectedMint = {
          data: mintAccount.data,
          executable: false,
          lamports: 1_461_600,
          owner: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        };

        it("reads a parsed account with number lamports and number parsed fields", async () => {
          answer({ context: { slot: 1 }, value: mintAccount });

          const account = await getChainAPI(FAKE_CONFIG).getAccountInfo(mint);

          expect(account).toEqual(expectedMint);
          expect(requests).toEqual([
            {
              method: "getAccountInfo",
              params: [mint, { commitment: "confirmed", encoding: "jsonParsed" }],
            },
          ]);
        });

        it("reads the nested integers of a stake history as numbers", async () => {
          const entry = {
            epoch: 900,
            stakeHistory: { effective: 5_000_000_000, activating: 12, deactivating: 3 },
          };
          answer({
            context: { slot: 1 },
            value: {
              ...mintAccount,
              data: {
                parsed: { info: [entry], type: "stakeHistory" },
                program: "sysvar",
                space: 16392,
              },
            },
          });

          const account = await getChainAPI(FAKE_CONFIG).getAccountInfo(
            "SysvarStakeHistory1111111111111111111111111",
          );

          const history = (account?.data as { parsed: { info: unknown[] } }).parsed.info;
          expect(history).toEqual([entry]);
          expect(history.every(isHistoryEntry)).toEqual(true);
        });

        it("reads the nested integers of a vote account as numbers", async () => {
          const voter = "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE";
          const info = {
            authorizedVoters: [{ authorizedVoter: voter, epoch: 880 }],
            authorizedWithdrawer: voter,
            commission: 7,
            epochCredits: [{ epoch: 880, credits: "100", previousCredits: "40" }],
            lastTimestamp: { slot: 300, timestamp: 1_700_000_000 },
            nodePubkey: voter,
            priorVoters: [],
            rootSlot: 290,
            votes: [{ slot: 299, confirmationCount: 31 }],
          };
          answer({
            context: { slot: 1 },
            value: {
              ...mintAccount,
              data: { parsed: { info, type: "vote" }, program: "vote", space: 3762 },
            },
          });

          const account = await getChainAPI(FAKE_CONFIG).getAccountInfo(
            "GE6atKoWiQ2pt3zL7N13pjNHjdLVys8LinG8qeJLcAiL",
          );

          const parsed = tryParseAsVoteAccount(account?.data as ParsedAccountData);
          expect(parsed).not.toBeInstanceOf(Error);
          expect(parsed).toMatchObject({
            authorizedVoters: [{ epoch: 880 }],
            lastTimestamp: { slot: 300, timestamp: 1_700_000_000 },
            rootSlot: 290,
            votes: [{ slot: 299, confirmationCount: 31 }],
          });
        });

        it("reads the nested integers of a mint extension as numbers", async () => {
          const fee = { epoch: 880, maximumFee: 5_000, transferFeeBasisPoints: 50 };
          answer({
            context: { slot: 1 },
            value: {
              ...mintAccount,
              data: {
                ...mintAccount.data,
                program: "spl-token-2022",
                parsed: {
                  ...mintAccount.data.parsed,
                  info: {
                    ...mintAccount.data.parsed.info,
                    extensions: [
                      {
                        extension: "transferFeeConfig",
                        state: {
                          newerTransferFee: fee,
                          olderTransferFee: fee,
                          transferFeeConfigAuthority: null,
                          withdrawWithheldAuthority: null,
                          withheldAmount: 12,
                        },
                      },
                    ],
                  },
                },
              },
            },
          });

          const account = await getChainAPI(FAKE_CONFIG).getAccountInfo(mint);

          const parsed = tryParseAsMintAccount(account?.data as ParsedAccountData);
          expect(parsed).not.toBeInstanceOf(Error);
          expect(parsed).toMatchObject({
            extensions: [{ state: { newerTransferFee: fee, withheldAmount: 12 } }],
          });
        });

        it("reads a missing account as null", async () => {
          answer({ context: { slot: 1 }, value: null });

          const account = await getChainAPI(FAKE_CONFIG).getAccountInfo(mint);

          expect(account).toEqual(null);
        });

        it("keeps the raw data of an account the node cannot parse", async () => {
          answer({
            context: { slot: 1 },
            value: { ...mintAccount, data: ["AQID", "base64"] },
          });

          const account = await getChainAPI(FAKE_CONFIG).getAccountInfo(mint);

          expect(account?.data).toEqual(["AQID", "base64"]);
        });

        it("reads several accounts in order, keeping the missing ones as null", async () => {
          const other = "7VHUFJHWu2CuExkJcJrzhQPJ2oygupTWkL2A2For4BmE";
          answer({ context: { slot: 1 }, value: [mintAccount, null] });

          const accounts = await getChainAPI(FAKE_CONFIG).getMultipleAccounts([mint, other]);

          expect(accounts).toEqual([expectedMint, null]);
          expect(requests).toEqual([
            {
              method: "getMultipleAccounts",
              params: [[mint, other], { commitment: "confirmed", encoding: "jsonParsed" }],
            },
          ]);
        });

        it("maps an RPC error on several accounts to a NetworkError", async () => {
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, () =>
              rpcJson({ id: "0", error: { code: -32603, message: "Node is unhealthy" } }),
            ),
          );

          const error = await getChainAPI(FAKE_CONFIG)
            .getMultipleAccounts([mint])
            .catch((e: unknown) => e);

          expect(error).toBeInstanceOf(NetworkError);
          expect((error as NetworkError).message).toContain("Node is unhealthy");
        });
      });

      describe("with the production formatting of Kit errors", () => {
        const initialNodeEnv = process.env.NODE_ENV;

        beforeEach(() => {
          process.env.NODE_ENV = "production";
        });
        afterEach(() => {
          process.env.NODE_ENV = initialNodeEnv;
        });

        it.each([
          ["a server message", { code: -32602, message: "Invalid param: WrongSize" }],
          [
            "a known code",
            { code: -32005, message: "Node is behind", data: { numSlotsBehind: 7 } },
          ],
        ])("keeps a readable reason and the original error for %s", async (_name, rpcError) => {
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, () => rpcJson({ id: "0", error: rpcError })),
          );

          const error = await getChainAPI(FAKE_CONFIG)
            .getEpochInfo()
            .catch((e: unknown) => e);

          expect(error).toBeInstanceOf(NetworkError);
          expect((error as NetworkError).message).not.toContain("npx @solana/errors decode");
          expect((error as NetworkError).cause).toMatchObject({ name: "SolanaError" });
        });

        it("reports the server message of an invalid parameters error", async () => {
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, () =>
              rpcJson({ id: "0", error: { code: -32602, message: "Invalid param: WrongSize" } }),
            ),
          );

          const error = await getChainAPI(FAKE_CONFIG)
            .getEpochInfo()
            .catch((e: unknown) => e);

          expect(error).toMatchObject({ message: "Invalid param: WrongSize" });
        });

        it("reports the numeric details of a known code without a server message", async () => {
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, () =>
              rpcJson({
                id: "0",
                error: { code: -32005, message: "Node is behind", data: { numSlotsBehind: 7 } },
              }),
            ),
          );

          const error = await getChainAPI(FAKE_CONFIG)
            .getEpochInfo()
            .catch((e: unknown) => e);

          expect(error).toMatchObject({ message: expect.stringContaining("7") });
        });

        it("reports the status of an HTTP failure", async () => {
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, () => new HttpResponse(null, { status: 400 })),
          );

          const error = await getChainAPI(FAKE_CONFIG)
            .getEpochInfo()
            .catch((e: unknown) => e);

          expect(error).toMatchObject({ message: expect.stringContaining("HTTP 400") });
        });
      });

      it("maps an RPC error to a NetworkError carrying the server message", async () => {
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, () =>
            rpcJson({ id: "0", error: { code: -32603, message: "Node is unhealthy" } }),
          ),
        );

        const error = await getChainAPI(FAKE_CONFIG)
          .getEpochInfo()
          .catch((e: unknown) => e);

        expect(error).toBeInstanceOf(NetworkError);
        expect(error).toMatchObject({ message: expect.stringContaining("Node is unhealthy") });
      });
    });

    describe("getSignaturesForAddressBatch", () => {
      const mockServer = setupServer();

      beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
      afterEach(() => mockServer.resetHandlers());
      afterAll(() => mockServer.close());

      it("refuses a batch-level failure rather than reading it as empty history", async () => {
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, () =>
            HttpResponse.json({ jsonrpc: "2.0", error: { code: -32601 }, id: null }),
          ),
        );

        await expect(
          getChainAPI(FAKE_CONFIG).getSignaturesForAddressBatch([{ address: "addr1" }]),
        ).rejects.toThrow("batch failed");
      });
    });

    describe("getStakeAccountsByWithdrawAuth", () => {
      const mockServer = setupServer();
      const authAddr = "AuthorityAddress111111111111111111111111111";

      beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
      afterEach(() => mockServer.resetHandlers());
      afterAll(() => mockServer.close());

      it("retries a rate-limited call instead of surfacing it", async () => {
        let calls = 0;
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, () => {
            calls++;
            return calls === 1
              ? rpcJson({ error: { code: -32603, message: "Upstream returned 429" } })
              : rpcJson({ result: { accounts: [stakeAccount(FIRST_STAKE_ACCOUNT)] } });
          }),
        );

        const result = await getChainAPI(FAKE_CONFIG).getStakeAccountsByWithdrawAuth(authAddr);

        expect(calls).toBe(2);
        expect(result.map(({ pubkey }) => pubkey)).toEqual([FIRST_STAKE_ACCOUNT]);
      });

      it("surfaces a rate-limited call when the config allows no retry", async () => {
        let calls = 0;
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, () => {
            calls++;
            return rpcJson({ error: { code: -32603, message: "Upstream returned 429" } });
          }),
        );

        await expect(
          getChainAPI({ ...FAKE_CONFIG, retries: 0 }).getStakeAccountsByWithdrawAuth(authAddr),
        ).rejects.toThrow("Upstream returned 429");
        expect(calls).toBe(1);
      });

      it("follows getProgramAccountsV2 pagination", async () => {
        const cursors: unknown[] = [];
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
            const { params } = (await request.json()) as {
              params: [string, { paginationKey?: string }];
            };
            cursors.push(params[1].paginationKey);
            return params[1].paginationKey
              ? rpcJson({
                  result: { accounts: [stakeAccount(SECOND_STAKE_ACCOUNT)] },
                })
              : rpcJson({
                  result: {
                    accounts: [stakeAccount(FIRST_STAKE_ACCOUNT)],
                    paginationKey: "page-2-cursor",
                  },
                });
          }),
        );

        const result = await getChainAPI(FAKE_CONFIG).getStakeAccountsByWithdrawAuth(authAddr);

        expect(result.map(({ pubkey }) => pubkey)).toEqual([
          FIRST_STAKE_ACCOUNT,
          SECOND_STAKE_ACCOUNT,
        ]);
        // Only the cursor ends the pagination, so it has to be sent back as-is.
        expect(cursors).toEqual([undefined, "page-2-cursor"]);
        expect(result[0].account).toEqual({
          lamports: 1000,
          owner: STAKE_PROGRAM_ADDRESS,
          executable: false,
          data: { program: "stake", parsed: { type: "uninitialized" }, space: 200 },
        });
      });

      it("maps an RPC error to a NetworkError", async () => {
        mockServer.use(
          http.post(FAKE_CONFIG.endpoint, () =>
            rpcJson({
              error: { code: -32005, message: "Request deprioritized" },
            }),
          ),
        );

        await expect(
          getChainAPI(FAKE_CONFIG).getStakeAccountsByWithdrawAuth(authAddr),
        ).rejects.toBeInstanceOf(NetworkError);
      });

      describe("when the endpoint has no V2 method", () => {
        const requests: Array<{ method: string; params: unknown[] }> = [];

        beforeEach(() => {
          requests.length = 0;
        });

        const answerV1With = (accounts: unknown[]) =>
          mockServer.use(
            http.post(FAKE_CONFIG.endpoint, async ({ request }) => {
              const { method, params } = (await request.json()) as {
                method: string;
                params: unknown[];
              };
              requests.push({ method, params });
              return method === "getProgramAccountsV2"
                ? rpcJson({ error: { code: -32601, message: "Method not found" } })
                : rpcJson({ result: accounts });
            }),
          );

        it("falls back to getProgramAccounts with the same filters", async () => {
          answerV1With([stakeAccount(FIRST_STAKE_ACCOUNT)]);

          await getChainAPI(FAKE_CONFIG).getStakeAccountsByWithdrawAuth(authAddr);

          expect(requests.map(({ method }) => method)).toEqual([
            "getProgramAccountsV2",
            "getProgramAccounts",
          ]);
          expect(requests[1].params).toEqual([
            STAKE_PROGRAM_ADDRESS,
            {
              commitment: "confirmed",
              encoding: "jsonParsed",
              filters: [{ memcmp: { bytes: authAddr, encoding: "base58", offset: 44 } }],
            },
          ]);
        });

        it("reads the same accounts as the paginated read, with number fields", async () => {
          const delegated = {
            ...stakeAccount(FIRST_STAKE_ACCOUNT),
            account: {
              ...stakeAccount(FIRST_STAKE_ACCOUNT).account,
              data: {
                program: "stake",
                parsed: { type: "delegated", info: { stake: { creditsObserved: 100 } } },
                space: 200,
              },
            },
          };
          answerV1With([delegated]);

          const result = await getChainAPI(FAKE_CONFIG).getStakeAccountsByWithdrawAuth(authAddr);

          expect(result).toEqual([
            {
              pubkey: FIRST_STAKE_ACCOUNT,
              account: {
                lamports: 1000,
                owner: STAKE_PROGRAM_ADDRESS,
                executable: false,
                data: delegated.account.data,
              },
            },
          ]);
        });
      });
    });
  });
});
