import type { AccountShapeInfo } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import {
  CryptoCurrencyIdSchema,
  TokenCurrencyIdSchema,
} from "@ledgerhq/ledger-wallet-framework/types";
import type { OperationType, SyncConfig } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { makeGetAccountShape, postSync } from "../../synchronisation";
import { TON_API_MOCKED, createMockTonContext, mockTonConfig } from "../../test/context";
import {
  NOT_MASTER_RAW,
  OWNER,
  OWNER_JETTON_WALLET_RAW,
  OWNER_PUBLIC_KEY,
  OWNER_RAW,
  abortedSendRetryTx,
  abortedSendTx,
  jettonIn,
  jettonInTrace,
  jettonNotifyTx,
  jettonOut,
  jettonOutTrace,
  jettonSendTx,
  rejectedSendTrace,
} from "../../test/history.fixtures";
import type { TonAccount, TonOperation } from "../../types";

const ACCOUNT_ID = "js:2:ton:owner:";
const TOKEN_ACCOUNT_ID = `${ACCOUNT_ID}+ton%2Fjetton%2Fnot`;

const operation = (
  accountId: string,
  type: OperationType,
  hash: string,
  hasFailed = false,
): TonOperation => ({
  id: encodeOperationId(accountId, hash, type),
  hash,
  type,
  value: new BigNumber(0),
  fee: new BigNumber(0),
  blockHeight: 1,
  blockHash: null,
  hasFailed,
  accountId,
  senders: [],
  recipients: [],
  date: new Date(0),
  extra: { lt: "", explorerHash: "", comment: { isEncrypted: false, text: "" } },
});

const account = (
  operations: TonOperation[],
  pendingOperations: TonOperation[],
  tokenPendingOperations: TonOperation[] = [],
) =>
  ({
    id: ACCOUNT_ID,
    operations,
    pendingOperations,
    subAccounts: [
      {
        id: TOKEN_ACCOUNT_ID,
        type: "TokenAccount",
        operations: [],
        pendingOperations: tokenPendingOperations,
      },
    ],
  }) as unknown as TonAccount;

describe("postSync", () => {
  const pendingSend = operation(ACCOUNT_ID, "OUT", "signed-message");
  const pendingJettonSend = operation(TOKEN_ACCOUNT_ID, "OUT", "signed-message");

  it("settles a pending send, and its jetton leg, by the failed fee-only operation of its signed message", () => {
    const synced = postSync(
      account([], [pendingSend], [pendingJettonSend]),
      account([operation(ACCOUNT_ID, "FEES", "signed-message", true)], [], [pendingJettonSend]),
    );

    expect(synced.pendingOperations).toEqual([]);
    expect(synced.subAccounts?.[0].pendingOperations).toEqual([]);
  });

  it("keeps a pending send no synced operation settles", () => {
    const synced = postSync(
      account([], [pendingSend], [pendingJettonSend]),
      account([operation(ACCOUNT_ID, "IN", "another-message")], [], [pendingJettonSend]),
    );

    expect(synced.pendingOperations).toEqual([pendingSend]);
    expect(synced.subAccounts?.[0].pendingOperations).toEqual([pendingJettonSend]);
  });
});

const NOT_TOKEN = {
  id: TokenCurrencyIdSchema.parse("ton/jetton/eqavlwfdxgf2lxm67y4yzc17wykd9a0guwpkms1gosm__not"),
  type: "TokenCurrency" as const,
  contractAddress: "EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT",
  parentCurrencyId: CryptoCurrencyIdSchema.parse("ton"),
  tokenType: "jetton",
  name: "Notcoin",
  ticker: "NOT",
  units: [{ name: "NOT", code: "NOT", magnitude: 9 }],
};

describe("getAccountShape", () => {
  const server = setupServer();
  const getAccountShape = makeGetAccountShape(createMockTonContext());

  beforeAll(() => {
    setCryptoAssetsStore({
      findTokenById: async id => (id === NOT_TOKEN.id ? NOT_TOKEN : undefined),
      findTokenByAddressInCurrency: async () => NOT_TOKEN,
      getTokensSyncHash: async () => "0",
    });
    server.listen({ onUnhandledRequest: "error" });
  });
  afterAll(() => server.close());

  const endLt = (request: Request) => new URL(request.url).searchParams.get("end_lt");

  const serveHistory = ({
    transactions,
    transfers = [],
    traces = [],
    api = TON_API_MOCKED,
    messageHash,
  }: {
    transactions: { lt: string }[];
    transfers?: { transaction_lt: string }[];
    traces?: { trace_id: string }[];
    api?: string;
    /** The hash of the message that started each jetton transfer, as the indexer reports it. */
    messageHash?: string;
  }) =>
    server.use(
      http.get(`${api}/masterchainInfo`, () => HttpResponse.json({ last: { seqno: 40170400 } })),
      http.get(`${api}/account`, () =>
        HttpResponse.json({
          balance: "1000000000",
          last_transaction_lt: transactions[0].lt,
          status: "active",
        }),
      ),
      http.get(`${api}/wallet`, () => HttpResponse.json({ seqno: 3 })),
      http.get(`${api}/transactions`, ({ request }) =>
        HttpResponse.json({
          transactions: endLt(request)
            ? transactions.filter(tx => tx.lt === endLt(request))
            : transactions,
          address_book: {},
        }),
      ),
      http.get(`${api}/jetton/transfers`, ({ request }) =>
        HttpResponse.json({
          jetton_transfers: endLt(request)
            ? transfers.filter(row => row.transaction_lt === endLt(request))
            : transfers,
        }),
      ),
      http.get(`${api}/adjacentTransactions`, () =>
        HttpResponse.json({
          transactions: messageHash ? [{ in_msg: { hash: messageHash } }] : [],
          address_book: {},
        }),
      ),
      http.get(`${api}/traces`, ({ request }) => {
        const ids = new URL(request.url).searchParams.getAll("trace_id");
        return HttpResponse.json({ traces: traces.filter(trace => ids.includes(trace.trace_id)) });
      }),
      http.get(`${api}/jetton/wallets`, () =>
        HttpResponse.json({
          jetton_wallets: [
            {
              address: OWNER_JETTON_WALLET_RAW,
              balance: "35000000000",
              owner: OWNER_RAW,
              jetton: NOT_MASTER_RAW,
            },
          ],
        }),
      ),
    );

  const syncShape = (shape = getAccountShape) =>
    shape(
      {
        address: OWNER,
        currency: getCryptoCurrencyById("ton"),
        derivationMode: "",
        index: 0,
        derivationPath: "44'/607'/0'",
        rest: { publicKey: OWNER_PUBLIC_KEY },
      } as unknown as AccountShapeInfo<TonAccount>,
      { paginationConfig: {}, blacklistedTokenIds: [] } as unknown as SyncConfig,
    );

  it("lists a token account's operations newest first, a rejected send among them", async () => {
    serveHistory({
      transactions: [jettonSendTx, jettonNotifyTx],
      transfers: [jettonIn],
      traces: [rejectedSendTrace, jettonInTrace],
    });

    const shape = await syncShape();

    const [notAccount] = shape.subAccounts ?? [];
    expect(notAccount.operations.map(op => [op.type, op.hasFailed, op.date])).toEqual([
      ["OUT", true, new Date(jettonSendTx.now * 1000)],
      ["IN", false, new Date(jettonIn.transaction_now * 1000)],
    ]);
    expect(notAccount.creationDate).toEqual(new Date(jettonIn.transaction_now * 1000));
  });

  it("charges a failed send the fees of every attempt of its signed message", async () => {
    serveHistory({ transactions: [abortedSendRetryTx, abortedSendTx] });

    const shape = await syncShape();

    expect(shape.operations?.map(op => [op.type, op.hasFailed, op.value, op.fee])).toEqual([
      ["FEES", true, new BigNumber(5201342), new BigNumber(5201342)],
    ]);
  });

  it("keys a sent jetton by the message hash of the indexer it syncs from", async () => {
    const OTHER_API = "https://other.mocked/api/v3";
    const history = {
      transactions: [jettonSendTx],
      transfers: [jettonOut],
      traces: [jettonOutTrace],
    };
    serveHistory({ ...history, messageHash: "message-from-first-indexer" });
    serveHistory({ ...history, api: OTHER_API, messageHash: "message-from-other-indexer" });
    let url = TON_API_MOCKED;
    const shape = makeGetAccountShape({
      ...createMockTonContext(),
      config: () => Promise.resolve({ ...mockTonConfig, node: { url } }),
    });
    const sentJettonIdIs = async (messageHash: string) => {
      const [tokenAccount] = (await syncShape(shape)).subAccounts ?? [];
      const sent = tokenAccount.operations.find(op => op.type === "OUT");
      expect(sent?.id).toBe(encodeOperationId(tokenAccount.id, messageHash, "OUT"));
    };

    await sentJettonIdIs("message-from-first-indexer");
    url = OTHER_API;
    await sentJettonIdIs("message-from-other-indexer");
  });

  it("pages the history by the configured maxTxQuery", async () => {
    serveHistory({ transactions: [abortedSendRetryTx, abortedSendTx] });
    const limits: (string | null)[] = [];
    server.use(
      http.get(`${TON_API_MOCKED}/transactions`, ({ request }) => {
        limits.push(new URL(request.url).searchParams.get("limit"));
        return HttpResponse.json({ transactions: [abortedSendRetryTx], address_book: {} });
      }),
    );

    await syncShape(
      makeGetAccountShape(
        createMockTonContext({ ...mockTonConfig, node: { url: TON_API_MOCKED, maxTxQuery: 50 } }),
      ),
    );

    expect(limits.length).toBeGreaterThan(0);
    expect(new Set(limits)).toEqual(new Set(["50"]));
  });
});
