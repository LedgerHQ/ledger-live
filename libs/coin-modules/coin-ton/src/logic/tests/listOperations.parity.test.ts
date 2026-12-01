import type { Operation } from "@ledgerhq/coin-module-framework/api/index";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { decodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import {
  CryptoCurrencyIdSchema,
  TokenCurrencyIdSchema,
} from "@ledgerhq/ledger-wallet-framework/types";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
  mockAccountId,
  mockAddress,
  tonTransactionResponse,
} from "../../__tests__/fixtures/common.fixtures";
import type {
  TonAddressBook,
  TonJettonTransfer,
  TonTransaction,
} from "../../bridge/bridgeHelpers/api.types";
import { jettonOutcomeReader } from "../../bridge/bridgeHelpers/jettonOutcomes";
import {
  mapJettonTxToOps,
  mapRejectedJettonSendToOps,
  mapTxToOps,
} from "../../bridge/bridgeHelpers/txn";
import { setCoinConfig } from "../../config";
import { TON_API_MOCKED, createMockTonContext, mockTonConfig } from "../../test/context";
import {
  NOT_MASTER_RAW,
  OWNER,
  OWNER_JETTON_WALLET_RAW,
  OWNER_RAW,
  abortedSendRetryTx,
  abortedSendTx,
  bouncedDeliveryTrace,
  jettonIn,
  jettonInTrace,
  jettonNotifyTx,
  jettonOut,
  jettonOutTrace,
  jettonSendTx,
  rejectedReceiptTrace,
  rejectedSendTrace,
  skippedSendTx,
} from "../../test/history.fixtures";
import type { TonOperation } from "../../types";
import { mergeFailedAttempts } from "../failedSend";
import { listOperations } from "../listOperations";

const legacyView = (op: TonOperation) => ({
  type: op.type,
  hash: decodeOperationId(op.id).hash,
  value: BigInt(op.value.toFixed()),
  fees: BigInt(op.fee.toFixed()),
  senders: op.senders,
  recipients: op.recipients,
  failed: op.hasFailed,
  date: op.date,
  height: op.blockHeight,
  extra: op.extra,
});

const valueOnceAdapted = (op: Operation) =>
  op.tx.failed && op.asset.type === "native" ? op.tx.fees : op.value;

const apiView = (op: Operation) => ({
  type: op.type,
  hash: op.tx.hash,
  value: valueOnceAdapted(op),
  fees: op.tx.fees,
  senders: op.senders,
  recipients: op.recipients,
  failed: op.tx.failed,
  date: op.tx.date,
  height: op.tx.block.height,
  extra: (op.details as { familyExtra: unknown }).familyExtra,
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

const asTx = (tx: unknown) => tx as TonTransaction;
const asRow = (row: unknown) => row as TonJettonTransfer;

const OWNER_NOT_WALLET = {
  address: OWNER_JETTON_WALLET_RAW,
  balance: "35000000000",
  owner: OWNER_RAW,
  jetton: NOT_MASTER_RAW,
};

const legacyJettonOps = async (transactions: unknown[], transfers: unknown[]) => {
  const { deliveryFailed, rejectedSends } = await jettonOutcomeReader()(
    OWNER,
    transactions.map(asTx),
    transfers.map(asRow),
  );
  const adjacentTransactionHashes = new Map([
    [jettonOut.transaction_hash, jettonSendTx.in_msg.hash],
  ]);
  const listed = transfers.map(row =>
    mapJettonTxToOps(
      mockAccountId,
      OWNER,
      {},
      adjacentTransactionHashes,
      deliveryFailed,
    )(asRow(row)),
  );
  const rejected = rejectedSends.map(mapRejectedJettonSendToOps(mockAccountId, OWNER, {}));
  return (await Promise.all([...listed, ...rejected])).flat();
};

const base = tonTransactionResponse.transactions[0];
const inMessage = base.in_msg as NonNullable<TonTransaction["in_msg"]>;
const sentBy = (outMsgs: Partial<typeof inMessage>[]): TonTransaction => ({
  ...base,
  in_msg: null,
  out_msgs: outMsgs.map(message => ({ ...inMessage, source: base.account, ...message })),
});
const MAIN = "0:9220C181A6CFEACD11B7B8F62138DF1BB9CC82B6ED2661D2F5FAEE204B3EFB20";
const SECONDARY = "0:D49106E94D5220B7BBFAEBE253151FB7F9E5D1173FF857AE85F947E7EAF3A0D0";
const BOOK: TonAddressBook = {
  [MAIN]: { user_friendly: "EQCSIMGBps_qzRG3uPYhON8bucyCtu0mYdL1-u4gSz77IK7z" },
  [SECONDARY]: { user_friendly: "EQDUkQbpTVIgt7v66-JTFR-3-eXRFz_4V66F-Ufn6vOg0KzT" },
};

describe("listOperations parity with the legacy bridge", () => {
  const server = setupServer();
  const context = createMockTonContext();

  const serve = ({
    transactions = [],
    transfers = [],
    traces = [],
    wallets = [],
    addressBook = {},
  }: {
    transactions?: unknown[];
    transfers?: unknown[];
    traces?: unknown[];
    wallets?: unknown[];
    addressBook?: TonAddressBook;
  }) =>
    server.use(
      http.get(`${TON_API_MOCKED}/transactions`, () =>
        HttpResponse.json({ transactions, address_book: addressBook }),
      ),
      http.get(`${TON_API_MOCKED}/jetton/transfers`, () =>
        HttpResponse.json({ jetton_transfers: transfers, address_book: {} }),
      ),
      http.get(`${TON_API_MOCKED}/traces`, () => HttpResponse.json({ traces })),
      http.get(`${TON_API_MOCKED}/jetton/wallets`, () =>
        HttpResponse.json({ jetton_wallets: wallets }),
      ),
    );

  beforeAll(() => {
    setCoinConfig(() => mockTonConfig);
    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: async () => NOT_TOKEN,
      getTokensSyncHash: async () => "0",
    });
    server.listen({ onUnhandledRequest: "error" });
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  describe("native transactions", () => {
    const cases: [string, TonTransaction, TonAddressBook][] = [
      ["an incoming transfer whose compute phase failed, credited, without fees", base, {}],
      ["an outgoing transfer", sentBy([{}]), {}],
      [
        "a multi-output outgoing transfer, aggregated",
        sentBy([
          { destination: MAIN, value: "37300000000", hash: "outMsgHashMain" },
          { destination: SECONDARY, value: "323750000", hash: "outMsgHashSecondary" },
        ]),
        BOOK,
      ],
      [
        "an outgoing transfer with a zero-value message, ignored",
        sentBy([
          {
            destination: "0:0000000000000000000000000000000000000000000000000000000000000000",
            value: "0",
            hash: "zeroValueHash",
          },
          { destination: SECONDARY, value: "5000000", hash: "valueHash" },
        ]),
        BOOK,
      ],
      [
        "several outputs to one recipient, deduplicated",
        sentBy([
          { destination: MAIN, value: "1000000", hash: "h1" },
          { destination: MAIN, value: "2000000", hash: "h2" },
        ]),
        BOOK,
      ],
    ];

    it.each(cases)("maps %s as the legacy bridge does", async (_, tx, addressBook) => {
      serve({ transactions: [tx], addressBook });

      const { items } = await listOperations(context, mockAddress, { minHeight: 0 });

      expect(items).toHaveLength(1);
      expect(items.map(apiView)).toEqual(
        mapTxToOps(mockAccountId, mockAddress, addressBook)(tx).map(legacyView),
      );
    });

    it("maps an incoming transfer with fees, without the legacy fee sub-operation", async () => {
      const tx = { ...base, total_fees: "15" };
      serve({ transactions: [tx] });

      const { items } = await listOperations(context, mockAddress, { minHeight: 0 });
      const legacy = mapTxToOps(mockAccountId, mockAddress, {})(tx);

      expect(items.map(apiView)).toEqual(legacy.map(legacyView));
      expect(legacy[0].subOperations?.map(op => op.type)).toEqual(["NONE"]);
    });

    it.each([
      ["a jetton notification credited by an aborted transaction", jettonNotifyTx],
      ["a signed send whose message was skipped", skippedSendTx],
      ["a signed send whose message aborted", abortedSendTx],
    ])("maps %s as the legacy bridge does", async (_, tx) => {
      serve({ transactions: [tx] });

      const { items } = await listOperations(context, OWNER, { minHeight: 0 });

      expect(items).toHaveLength(1);
      expect(items.map(apiView)).toEqual(
        mapTxToOps(mockAccountId, OWNER, {})(asTx(tx)).map(legacyView),
      );
    });

    it("merges the failed attempts of a signed message as the legacy bridge does", async () => {
      const attempts = [abortedSendRetryTx, abortedSendTx];
      serve({ transactions: attempts });

      const { items } = await listOperations(context, OWNER, { minHeight: 0 });
      const legacy = mergeFailedAttempts(attempts.map(asTx)).flatMap(
        mapTxToOps(mockAccountId, OWNER, {}),
      );

      expect(items.map(apiView)).toEqual(legacy.map(legacyView));
      expect(legacy).toHaveLength(1);
    });
  });

  describe("jetton transfers", () => {
    const tokenView = (op: TonOperation) => ({ ...legacyView(op), height: undefined });
    const apiTokenView = (op: Operation) => ({ ...apiView(op), height: undefined });

    it("maps a received jetton as the legacy bridge does, on its real block", async () => {
      serve({ transfers: [jettonIn], traces: [jettonInTrace] });

      const { items } = await listOperations(context, OWNER, { minHeight: 0 });
      const legacy = await mapJettonTxToOps(mockAccountId, OWNER, {})(jettonIn);

      expect(items.map(apiTokenView)).toEqual(legacy.map(tokenView));
      expect(legacy[0].blockHeight).toBe(1);
      expect(items[0].tx.block.height).toBe(40170273);
    });

    it("maps a sent jetton under the same hash as the legacy bridge", async () => {
      serve({ transfers: [jettonOut], traces: [jettonOutTrace] });

      const { items } = await listOperations(context, OWNER, { minHeight: 0 });
      const adjacentTransactionHashes = new Map([
        [jettonOut.transaction_hash, jettonSendTx.in_msg.hash],
      ]);
      const legacy = await mapJettonTxToOps(
        mockAccountId,
        OWNER,
        {},
        adjacentTransactionHashes,
      )(jettonOut);

      expect(items.map(apiTokenView)).toEqual(legacy.map(tokenView));
    });

    it.each([
      ["gave the jettons back", "restored"],
      ["never gave the jettons back", "lost"],
    ] as const)(
      "maps a send whose rejected delivery %s as the legacy bridge does",
      async (_, restoration) => {
        serve({ transfers: [jettonOut], traces: [bouncedDeliveryTrace(restoration)] });

        const { items } = await listOperations(context, OWNER, { minHeight: 0 });
        const legacy = await legacyJettonOps([], [jettonOut]);

        expect(items.map(apiTokenView)).toEqual(legacy.map(tokenView));
      },
    );

    it("reports a receipt the owner's jetton wallet rejected as failed, for the generic adapter to drop as the legacy bridge does", async () => {
      serve({ transfers: [jettonIn], traces: [rejectedReceiptTrace] });

      const { items } = await listOperations(context, OWNER, { minHeight: 0 });
      const legacy = await legacyJettonOps([], [jettonIn]);

      expect(items.map(op => [op.type, op.tx.failed])).toEqual([["IN", true]]);
      expect(legacy).toEqual([]);
    });

    it("maps a send its own jetton wallet rejected as the legacy bridge does", async () => {
      serve({
        transactions: [jettonSendTx],
        traces: [rejectedSendTrace],
        wallets: [OWNER_NOT_WALLET],
      });

      const { items } = await listOperations(context, OWNER, { minHeight: 0 });
      const legacy = await legacyJettonOps([jettonSendTx], []);

      expect(items.filter(op => op.asset.type === "jetton").map(apiTokenView)).toEqual(
        legacy.map(tokenView),
      );
      expect(legacy).toHaveLength(1);
    });
  });
});
