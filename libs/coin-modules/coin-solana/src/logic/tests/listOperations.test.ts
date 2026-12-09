import { blockhash as toBlockhash } from "@solana/kit";
import type { ParsedInstruction, PartiallyDecodedInstruction } from "@solana/web3.js";
import { PublicKey } from "@solana/web3.js";
import { http, HttpResponse } from "msw";
import { listOperations } from "../listOperations";
import {
  server,
  rpcHandler as baseRpcHandler,
  createTestChainApi,
  TEST_ENDPOINT,
} from "./helpers/msw-rpc.mock";
import { TEST_CONFIG } from "../../test/coinConfig";

// listOperations caps its walk at the slot of the token account read: above every fixture signature.
const TOKEN_ACCOUNTS_READ_SLOT = 1_000_000;

const rpcHandler: typeof baseRpcHandler = handlers =>
  baseRpcHandler({
    getTokenAccountsByOwner: () => ({ context: { slot: TOKEN_ACCOUNTS_READ_SLOT }, value: [] }),
    ...handlers,
  });

const TEST_ADDRESS = "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM";
const TEST_RECIPIENT = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";
const TEST_BLOCKHASH = toBlockhash("EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3");

const api = createTestChainApi();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function makeParsedTx({
  accountKeys,
  fee = 5000,
  preBalances,
  postBalances,
  slot = 100,
  blockTime = 1700000000,
  err = null,
  instructions = [],
}: {
  accountKeys: { pubkey: string; signer: boolean; writable: boolean }[];
  fee?: number;
  preBalances: number[];
  postBalances: number[];
  slot?: number;
  blockTime?: number;
  err?: null | { InstructionError: [number, string] } | string;
  instructions?: object[];
}) {
  return {
    transaction: {
      signatures: ["sig-placeholder"],
      message: {
        accountKeys: accountKeys.map(k => ({ ...k, pubkey: new PublicKey(k.pubkey) })),
        recentBlockhash: TEST_BLOCKHASH,
        instructions: instructions as (ParsedInstruction | PartiallyDecodedInstruction)[],
      },
    },
    meta: {
      fee,
      preBalances,
      postBalances,
      preTokenBalances: [],
      postTokenBalances: [],
      err,
    },
    slot,
    blockTime,
    version: "legacy" as const,
  };
}

/** A real node returns the transaction carrying the requested signature; echo it back. */
function withSignature<T extends { transaction: { signatures: string[] } }>(
  tx: T | null,
  signature: string,
): T | null {
  return tx === null
    ? null
    : { ...tx, transaction: { ...tx.transaction, signatures: [signature] } };
}

describe("listOperations (MSW integration)", () => {
  it("should return empty page when no signatures found", async () => {
    server.use(
      rpcHandler({
        getSignaturesForAddress: () => [],
      }),
    );

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toEqual([]);
    expect(result.next).toBeUndefined();
  });

  it("intercepts error code -32020", async () => {
    server.use(
      http.post(TEST_ENDPOINT, async ({ request }) => {
        const body: unknown = await request.clone().json();
        if (Array.isArray(body)) {
          return HttpResponse.json(
            body.map((req: { id: string }) => ({
              jsonrpc: "2.0",
              error: { code: -32020, message: "Invalid param: until" },
              id: req.id,
            })),
          );
        }
        return HttpResponse.json({
          jsonrpc: "2.0",
          result: { context: { slot: TOKEN_ACCOUNTS_READ_SLOT }, value: [] },
          id: "1",
        });
      }),
    );

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result).toEqual({ items: [] });
  });

  it("should parse an OUT operation from RPC data", async () => {
    const blockTime = 1700000000;
    server.use(
      rpcHandler({
        getSignaturesForAddress: () => [
          {
            signature: "sig1",
            slot: 100,
            blockTime,
            err: null,
            memo: null,
            confirmationStatus: "finalized",
          },
        ],
        getTransaction: params =>
          withSignature(
            makeParsedTx({
              accountKeys: [
                { pubkey: TEST_ADDRESS, signer: true, writable: true },
                { pubkey: TEST_RECIPIENT, signer: false, writable: true },
              ],
              preBalances: [1_000_000_000, 0],
              postBalances: [899_995_000, 100_000_000],
              slot: 100,
              blockTime,
            }),
            String(params[0]),
          ),
      }),
    );

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    const op = result.items[0];
    expect(op.type).toBe("OUT");
    expect(op.value).toBe(100_000_000n);
    expect(op.senders).toEqual([TEST_ADDRESS]);
    expect(op.recipients).toEqual([TEST_RECIPIENT]);
    expect(op.tx.hash).toBe("sig1");
    expect(op.tx.fees).toBe(5000n);
    expect(op.tx.block.height).toBe(100);
    expect(op.tx.failed).toBe(false);
  });

  it("should filter by minHeight", async () => {
    const blockTime = 1700000000;
    server.use(
      rpcHandler({
        getSignaturesForAddress: () => [
          {
            signature: "sig-low",
            slot: 50,
            blockTime,
            err: null,
            memo: null,
            confirmationStatus: "finalized",
          },
          {
            signature: "sig-high",
            slot: 200,
            blockTime,
            err: null,
            memo: null,
            confirmationStatus: "finalized",
          },
        ],
        getTransaction: params =>
          withSignature(
            makeParsedTx({
              accountKeys: [{ pubkey: TEST_ADDRESS, signer: true, writable: true }],
              preBalances: [1_000_000],
              postBalances: [995_000],
              blockTime,
            }),
            String(params[0]),
          ),
      }),
    );

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 100,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].tx.block.height).toBe(200);
  });

  it("should pair operations with their own transaction when the RPC answers out of order", async () => {
    const blockTime = 1700000000;
    const txBySignature: Record<string, ReturnType<typeof makeParsedTx>> = {
      sig1: makeParsedTx({
        accountKeys: [
          { pubkey: TEST_ADDRESS, signer: true, writable: true },
          { pubkey: TEST_RECIPIENT, signer: false, writable: true },
        ],
        preBalances: [1_000_000_000, 0],
        postBalances: [899_995_000, 100_000_000],
        blockTime,
      }),
      sig2: makeParsedTx({
        accountKeys: [{ pubkey: TEST_ADDRESS, signer: true, writable: true }],
        preBalances: [1_000_000_000],
        postBalances: [1_672_400_000],
        blockTime,
      }),
    };

    server.use(
      http.post(TEST_ENDPOINT, async ({ request }) => {
        const body = (await request.json()) as
          | { method: string; params: unknown[]; id: unknown }
          | { method: string; params: unknown[]; id: unknown }[];

        if (!Array.isArray(body) && body.method === "getTokenAccountsByOwner") {
          return HttpResponse.json({
            jsonrpc: "2.0",
            result: { context: { slot: TOKEN_ACCOUNTS_READ_SLOT }, value: [] },
            id: body.id,
          });
        }

        if (!Array.isArray(body) && body.method === "getTransaction") {
          const signature = String(body.params[0]);
          await new Promise(resolve => setTimeout(resolve, signature === "sig1" ? 20 : 0));
          return HttpResponse.json({
            jsonrpc: "2.0",
            result: withSignature(txBySignature[signature] ?? null, signature),
            id: body.id,
          });
        }

        if (!Array.isArray(body)) {
          return HttpResponse.json({
            jsonrpc: "2.0",
            result: Object.keys(txBySignature).map(signature => ({
              signature,
              slot: 100,
              blockTime,
              err: null,
              memo: null,
              confirmationStatus: "finalized",
            })),
            id: body.id,
          });
        }

        if (body[0]?.method === "getSignaturesForAddress") {
          return HttpResponse.json(
            body
              .map(req => ({
                jsonrpc: "2.0",
                result: Object.keys(txBySignature).map(signature => ({
                  signature,
                  slot: 100,
                  blockTime,
                  err: null,
                  memo: null,
                  confirmationStatus: "finalized",
                })),
                id: req.id,
              }))
              .reverse(),
          );
        }

        // Answer the getTransaction batch in reverse order, as a node is free to do.
        const responses = body.map(req => {
          const signature = String(req.params[0]);
          return {
            jsonrpc: "2.0",
            result: withSignature(txBySignature[signature] ?? null, signature),
            id: req.id,
          };
        });
        return HttpResponse.json(responses.reverse());
      }),
    );

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({
      tx: expect.objectContaining({ hash: "sig1" }),
      type: "OUT",
      value: 100_000_000n,
    });
    expect(result.items[1]).toMatchObject({
      tx: expect.objectContaining({ hash: "sig2" }),
      type: "IN",
      value: 672_405_000n,
    });
  });

  it("should throw when order is asc", async () => {
    await expect(
      listOperations(api, TEST_CONFIG, TEST_ADDRESS, { minHeight: 0, order: "asc" }),
    ).rejects.toThrow("ascending order is not supported");
  });

  describe("SPL Token operations", () => {
    const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
    const TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

    it("should return an OUT token operation when sender's token balance decreases", async () => {
      const blockTime = 1700000000;
      server.use(
        rpcHandler({
          getSignaturesForAddress: () => [
            {
              signature: "sig-token-out",
              slot: 200,
              blockTime,
              err: null,
              memo: null,
              confirmationStatus: "finalized",
            },
          ],
          getTransaction: params =>
            withSignature(
              {
                ...makeParsedTx({
                  accountKeys: [
                    { pubkey: TEST_ADDRESS, signer: true, writable: true },
                    { pubkey: TEST_RECIPIENT, signer: false, writable: true },
                  ],
                  preBalances: [1_000_000_000, 2039280],
                  postBalances: [999_995_000, 2039280],
                  blockTime,
                }),
                meta: {
                  fee: 5000,
                  preBalances: [1_000_000_000, 2039280],
                  postBalances: [999_995_000, 2039280],
                  err: null,
                  preTokenBalances: [
                    {
                      accountIndex: 0,
                      mint: USDC_MINT,
                      owner: TEST_ADDRESS,
                      programId: TOKEN_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "5000000",
                        decimals: 6,
                        uiAmount: 5.0,
                      },
                    },
                  ],
                  postTokenBalances: [
                    {
                      accountIndex: 0,
                      mint: USDC_MINT,
                      owner: TEST_ADDRESS,
                      programId: TOKEN_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "3000000",
                        decimals: 6,
                        uiAmount: 3.0,
                      },
                    },
                    {
                      accountIndex: 1,
                      mint: USDC_MINT,
                      owner: TEST_RECIPIENT,
                      programId: TOKEN_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "2000000",
                        decimals: 6,
                        uiAmount: 2.0,
                      },
                    },
                  ],
                },
              },
              String(params[0]),
            ),
        }),
      );

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);

      const op = tokenOps[0];
      expect(op.type).toBe("OUT");
      expect(op.value).toBe(2_000_000n);
      expect(op.senders).toEqual([TEST_ADDRESS]);
      expect(op.recipients).toEqual([TEST_RECIPIENT]);
      expect(op.asset).toEqual({
        type: "spl-token",
        assetReference: USDC_MINT,
        assetOwner: TEST_ADDRESS,
      });
      expect(op.tx.hash).toBe("sig-token-out");
      expect(op.details).toEqual({
        ledgerOpType: "OUT",
        assetAmount: "2000000",
        assetSenders: [TEST_ADDRESS],
        assetRecipients: [TEST_RECIPIENT],
      });
    });

    it("should return an IN token operation when recipient's token balance increases", async () => {
      const blockTime = 1700000000;
      server.use(
        rpcHandler({
          getSignaturesForAddress: () => [
            {
              signature: "sig-token-in",
              slot: 200,
              blockTime,
              err: null,
              memo: null,
              confirmationStatus: "finalized",
            },
          ],
          getTransaction: params =>
            withSignature(
              {
                ...makeParsedTx({
                  accountKeys: [
                    { pubkey: TEST_RECIPIENT, signer: true, writable: true },
                    { pubkey: TEST_ADDRESS, signer: false, writable: true },
                  ],
                  preBalances: [1_000_000_000, 500_000_000],
                  postBalances: [999_995_000, 500_000_000],
                  blockTime,
                }),
                meta: {
                  fee: 5000,
                  preBalances: [1_000_000_000, 500_000_000],
                  postBalances: [999_995_000, 500_000_000],
                  err: null,
                  preTokenBalances: [
                    {
                      accountIndex: 1,
                      mint: USDC_MINT,
                      owner: TEST_ADDRESS,
                      programId: TOKEN_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "1000000",
                        decimals: 6,
                        uiAmount: 1.0,
                      },
                    },
                    {
                      accountIndex: 0,
                      mint: USDC_MINT,
                      owner: TEST_RECIPIENT,
                      programId: TOKEN_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "9000000",
                        decimals: 6,
                        uiAmount: 9.0,
                      },
                    },
                  ],
                  postTokenBalances: [
                    {
                      accountIndex: 1,
                      mint: USDC_MINT,
                      owner: TEST_ADDRESS,
                      programId: TOKEN_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "4000000",
                        decimals: 6,
                        uiAmount: 4.0,
                      },
                    },
                    {
                      accountIndex: 0,
                      mint: USDC_MINT,
                      owner: TEST_RECIPIENT,
                      programId: TOKEN_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "6000000",
                        decimals: 6,
                        uiAmount: 6.0,
                      },
                    },
                  ],
                },
              },
              String(params[0]),
            ),
        }),
      );

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);

      const op = tokenOps[0];
      expect(op.type).toBe("IN");
      expect(op.value).toBe(3_000_000n);
      expect(op.recipients).toEqual([TEST_ADDRESS]);
      expect(op.senders).toEqual([TEST_RECIPIENT]);
      expect(op.asset).toEqual({
        type: "spl-token",
        assetReference: USDC_MINT,
        assetOwner: TEST_ADDRESS,
      });
      expect(op.details).toEqual({
        ledgerOpType: "IN",
        assetAmount: "3000000",
        assetSenders: [TEST_RECIPIENT],
        assetRecipients: [TEST_ADDRESS],
      });
    });
  });

  describe("All operation types", () => {
    const VOTE_ACCOUNT = "EvnRmnMrd69kFdbLMxWkTn1icZ7DCceRhvmb2SJXqDo4";
    const STAKE_ACCOUNT = "9ZNTfG4NyQgxy2SWjSiQoUyBPEvXT2xo7fKc5hPYYJ7b";
    const blockTime = 1700000000;

    function makeSig(name: string) {
      return {
        signature: name,
        slot: 100,
        blockTime,
        err: null,
        memo: null,
        confirmationStatus: "finalized" as const,
      };
    }

    const PROGRAM_IDS: Record<string, string> = {
      system: "11111111111111111111111111111111",
      stake: "Stake11111111111111111111111111111111111111",
    };

    function ix(program: string, type: string, info?: Record<string, unknown>) {
      return {
        program,
        programId: new PublicKey(PROGRAM_IDS[program] ?? PROGRAM_IDS.system),
        parsed: { type, info: info ?? {} },
      };
    }

    const txMap: Record<string, ReturnType<typeof makeParsedTx>> = {
      "sig-out": makeParsedTx({
        accountKeys: [
          { pubkey: TEST_ADDRESS, signer: true, writable: true },
          { pubkey: TEST_RECIPIENT, signer: false, writable: true },
        ],
        preBalances: [1_000_000_000, 0],
        postBalances: [899_995_000, 100_000_000],
      }),
      "sig-in": makeParsedTx({
        accountKeys: [
          { pubkey: TEST_RECIPIENT, signer: true, writable: true },
          { pubkey: TEST_ADDRESS, signer: false, writable: true },
        ],
        preBalances: [0, 0],
        postBalances: [0, 100_000_000],
      }),
      "sig-fees": makeParsedTx({
        accountKeys: [{ pubkey: TEST_ADDRESS, signer: true, writable: true }],
        fee: 5000,
        preBalances: [1_000_000_000],
        postBalances: [999_995_000],
      }),
      "sig-none": makeParsedTx({
        accountKeys: [
          { pubkey: TEST_RECIPIENT, signer: true, writable: true },
          { pubkey: TEST_ADDRESS, signer: false, writable: true },
        ],
        preBalances: [1_000_000_000, 500_000],
        postBalances: [999_995_000, 500_000],
      }),
      "sig-delegate": makeParsedTx({
        accountKeys: [{ pubkey: TEST_ADDRESS, signer: true, writable: true }],
        preBalances: [10_000_000_000],
        postBalances: [7_000_000_000],
        instructions: [
          ix("system", "createAccountWithSeed"),
          ix("stake", "initialize"),
          ix("stake", "delegate", { voteAccount: VOTE_ACCOUNT }),
        ],
      }),
      "sig-undelegate": makeParsedTx({
        accountKeys: [{ pubkey: TEST_ADDRESS, signer: true, writable: true }],
        preBalances: [5_000_000_000],
        postBalances: [4_999_995_000],
        instructions: [ix("stake", "deactivate")],
      }),
      "sig-withdraw": makeParsedTx({
        accountKeys: [{ pubkey: TEST_ADDRESS, signer: true, writable: true }],
        preBalances: [5_000_000_000],
        postBalances: [7_999_995_000],
        instructions: [
          ix("stake", "withdraw", {
            stakeAccount: STAKE_ACCOUNT,
            lamports: 3_000_000_000,
          }),
        ],
      }),
    };

    let items: Awaited<ReturnType<typeof listOperations>>["items"];

    beforeAll(async () => {
      server.use(
        rpcHandler({
          getSignaturesForAddress: () => Object.keys(txMap).map(s => makeSig(s)),
          getTransaction: (params: unknown[]) =>
            withSignature(txMap[String(params[0])] ?? null, String(params[0])),
        }),
      );

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });
      items = result.items;
    });

    it("should produce all 7 expected native operation types", () => {
      const nativeOps = items.filter(op => op.asset.type === "native");
      const types = new Set(nativeOps.map(op => op.type));
      expect(types).toEqual(
        new Set(["OUT", "IN", "FEES", "NONE", "DELEGATE", "UNDELEGATE", "WITHDRAW_UNBONDED"]),
      );
    });

    it("should have correct OUT operation", () => {
      const op = items.find(op => op.tx.hash === "sig-out" && op.type === "OUT");
      expect(op).not.toBeUndefined();
      expect(op!.value).toBe(100_000_000n);
      expect(op!.senders).toEqual([TEST_ADDRESS]);
      expect(op!.recipients).toEqual([TEST_RECIPIENT]);
    });

    it("should have correct IN operation", () => {
      const op = items.find(op => op.tx.hash === "sig-in" && op.type === "IN");
      expect(op).not.toBeUndefined();
      expect(op!.value).toBe(100_000_000n);
      expect(op!.recipients).toContain(TEST_ADDRESS);
    });

    it("should have correct FEES operation", () => {
      const op = items.find(op => op.tx.hash === "sig-fees" && op.type === "FEES");
      expect(op).toMatchObject({ type: "FEES", value: 0n });
    });

    it("should have correct NONE operation", () => {
      const op = items.find(op => op.tx.hash === "sig-none" && op.type === "NONE");
      expect(op).not.toBeUndefined();
      expect(op!.value).toBe(0n);
    });

    it("should have correct DELEGATE operation", () => {
      const op = items.find(op => op.tx.hash === "sig-delegate" && op.type === "DELEGATE");
      expect(op).not.toBeUndefined();
      expect(op!.value).toBe(0n);
      expect(op!.details).toEqual(
        expect.objectContaining({
          stake: expect.objectContaining({
            address: VOTE_ACCOUNT,
            amount: 3_000_000_000n,
          }),
        }),
      );
    });

    it("should have correct UNDELEGATE operation", () => {
      const op = items.find(op => op.tx.hash === "sig-undelegate" && op.type === "UNDELEGATE");
      expect(op).not.toBeUndefined();
      expect(op!.value).toBe(0n);
    });

    it("should have correct WITHDRAW_UNBONDED operation", () => {
      const op = items.find(op => op.tx.hash === "sig-withdraw" && op.type === "WITHDRAW_UNBONDED");
      expect(op).not.toBeUndefined();
      expect(op!.value).toBe(5000n);
      expect(op!.details).toEqual(
        expect.objectContaining({
          stake: expect.objectContaining({
            address: STAKE_ACCOUNT,
            amount: 3_000_000_000n,
          }),
        }),
      );
    });
  });

  describe("Token-2022 operations", () => {
    const PYUSD_MINT = "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo";
    const TOKEN_2022_PROGRAM_ID = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

    it("should return an OUT Token-2022 operation", async () => {
      const blockTime = 1700000000;
      server.use(
        rpcHandler({
          getSignaturesForAddress: () => [
            {
              signature: "sig-t22-out",
              slot: 300,
              blockTime,
              err: null,
              memo: null,
              confirmationStatus: "finalized",
            },
          ],
          getTransaction: params =>
            withSignature(
              {
                ...makeParsedTx({
                  accountKeys: [
                    { pubkey: TEST_ADDRESS, signer: true, writable: true },
                    { pubkey: TEST_RECIPIENT, signer: false, writable: true },
                  ],
                  preBalances: [1_000_000_000, 2039280],
                  postBalances: [999_995_000, 2039280],
                  blockTime,
                }),
                meta: {
                  fee: 5000,
                  preBalances: [1_000_000_000, 2039280],
                  postBalances: [999_995_000, 2039280],
                  err: null,
                  preTokenBalances: [
                    {
                      accountIndex: 0,
                      mint: PYUSD_MINT,
                      owner: TEST_ADDRESS,
                      programId: TOKEN_2022_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "10000000",
                        decimals: 6,
                        uiAmount: 10.0,
                      },
                    },
                  ],
                  postTokenBalances: [
                    {
                      accountIndex: 0,
                      mint: PYUSD_MINT,
                      owner: TEST_ADDRESS,
                      programId: TOKEN_2022_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "5000000",
                        decimals: 6,
                        uiAmount: 5.0,
                      },
                    },
                    {
                      accountIndex: 1,
                      mint: PYUSD_MINT,
                      owner: TEST_RECIPIENT,
                      programId: TOKEN_2022_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "5000000",
                        decimals: 6,
                        uiAmount: 5.0,
                      },
                    },
                  ],
                },
              },
              String(params[0]),
            ),
        }),
      );

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);

      const op = tokenOps[0];
      expect(op.type).toBe("OUT");
      expect(op.value).toBe(5_000_000n);
      expect(op.asset).toEqual({
        type: "spl-token-2022",
        assetReference: PYUSD_MINT,
        assetOwner: TEST_ADDRESS,
      });
    });

    it("should return an IN Token-2022 operation", async () => {
      const blockTime = 1700000000;
      server.use(
        rpcHandler({
          getSignaturesForAddress: () => [
            {
              signature: "sig-t22-in",
              slot: 300,
              blockTime,
              err: null,
              memo: null,
              confirmationStatus: "finalized",
            },
          ],
          getTransaction: params =>
            withSignature(
              {
                ...makeParsedTx({
                  accountKeys: [
                    { pubkey: TEST_RECIPIENT, signer: true, writable: true },
                    { pubkey: TEST_ADDRESS, signer: false, writable: true },
                  ],
                  preBalances: [1_000_000_000, 500_000_000],
                  postBalances: [999_995_000, 500_000_000],
                  blockTime,
                }),
                meta: {
                  fee: 5000,
                  preBalances: [1_000_000_000, 500_000_000],
                  postBalances: [999_995_000, 500_000_000],
                  err: null,
                  preTokenBalances: [],
                  postTokenBalances: [
                    {
                      accountIndex: 1,
                      mint: PYUSD_MINT,
                      owner: TEST_ADDRESS,
                      programId: TOKEN_2022_PROGRAM_ID,
                      uiTokenAmount: {
                        amount: "8000000",
                        decimals: 6,
                        uiAmount: 8.0,
                      },
                    },
                  ],
                },
              },
              String(params[0]),
            ),
        }),
      );

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);

      const op = tokenOps[0];
      expect(op.type).toBe("IN");
      expect(op.value).toBe(8_000_000n);
      expect(op.recipients).toEqual([TEST_ADDRESS]);
    });
  });
});
