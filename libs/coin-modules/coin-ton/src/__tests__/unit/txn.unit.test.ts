import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  CryptoCurrencyIdSchema,
  TokenCurrencyIdSchema,
} from "@ledgerhq/ledger-wallet-framework/types";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { Address, Builder, Slice } from "@ton/core";
import BigNumber from "bignumber.js";
// eslint-disable-next-line no-restricted-imports
import flatMap from "lodash/flatMap";
import { TonJettonTransfer, TonTransaction } from "../../bridge/bridgeHelpers/api.types";
import {
  mapJettonTxToOps,
  mapRejectedJettonSendToOps,
  mapTxToOps,
} from "../../bridge/bridgeHelpers/txn";
import { dataToSlice, decodeForwardPayload, loadSnakeBytes } from "../../logic/forwardPayload";
import type { RejectedJettonTransfer } from "../../logic/traces";
import {
  NOT_MASTER_RAW,
  OWNER,
  OWNER_JETTON_WALLET,
  OWNER_JETTON_WALLET_RAW,
  PEER,
  PEER_RAW,
  abortedSendTx,
  jettonIn,
  jettonNotifyTx,
  jettonOut,
  jettonSendTx,
  rejectedSendTrace,
  skippedSendTx,
} from "../../test/history.fixtures";
import {
  jettonTransferResponse,
  mockAccountId,
  mockAddress,
  tonTransactionResponse,
} from "../fixtures/common.fixtures";

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

const bounceable = (raw: string) =>
  Address.parse(raw).toString({ urlSafe: true, bounceable: true });
const asTx = (tx: unknown) => tx as TonTransaction;
const NOT_ACCOUNT_ID = `${mockAccountId}+ton%2Fjetton%2Feqavlwfdxgf2lxm67y4yzc17wykd9a0guwpkms1gosm~!underscore!~~!underscore!~not`;

describe("Transaction functions", () => {
  describe("mapTxToOps", () => {
    it("maps an IN ton transaction whose compute phase failed as received, its value being credited", async () => {
      const { now, lt, hash, in_msg, total_fees, mc_block_seqno } =
        tonTransactionResponse.transactions[0];

      const finalOperation = flatMap(
        tonTransactionResponse.transactions,
        mapTxToOps(mockAccountId, mockAddress, tonTransactionResponse.address_book),
      );

      expect(finalOperation).toEqual([
        {
          accountId: mockAccountId,
          blockHash: null,
          blockHeight: mc_block_seqno,
          date: new Date(now * 1000), // now is defined in seconds
          extra: { comment: { isEncrypted: false, text: "" }, explorerHash: hash, lt },
          fee: BigNumber(total_fees),
          hasFailed: false,
          hash: in_msg?.hash,
          id: encodeOperationId(mockAccountId, in_msg?.hash ?? "", "IN"),
          recipients: [in_msg?.destination],
          senders: ["EQCVnqqL0OOiZi2BQnjVGm-ZeUYgfUhHgAi-vn9F8-94HwrH"],
          type: "IN",
          value: BigNumber(in_msg?.value ?? 0),
          subOperations: undefined,
        },
      ]);
    });

    it("should map an IN ton transaction with total_fees to a ledger operation", async () => {
      const transactions = [{ ...tonTransactionResponse.transactions[0], total_fees: "15" }];
      const { now, lt, hash, in_msg, total_fees, mc_block_seqno } = transactions[0];

      const finalOperation = flatMap(
        transactions,
        mapTxToOps(mockAccountId, mockAddress, tonTransactionResponse.address_book),
      );

      expect(finalOperation).toEqual([
        {
          accountId: mockAccountId,
          blockHash: null,
          blockHeight: mc_block_seqno,
          date: new Date(now * 1000), // now is defined in seconds
          extra: { comment: { isEncrypted: false, text: "" }, explorerHash: hash, lt },
          fee: BigNumber(total_fees),
          hasFailed: false,
          hash: in_msg?.hash,
          id: encodeOperationId(mockAccountId, in_msg?.hash ?? "", "IN"),
          recipients: [in_msg?.destination],
          senders: ["EQCVnqqL0OOiZi2BQnjVGm-ZeUYgfUhHgAi-vn9F8-94HwrH"],
          type: "IN",
          value: BigNumber(in_msg?.value ?? 0),
          subOperations: [
            {
              id: encodeOperationId(mockAccountId, in_msg?.hash ?? "", "NONE"),
              hash: in_msg?.hash,
              type: "NONE",
              value: BigNumber(total_fees),
              fee: BigNumber(0),
              blockHeight: mc_block_seqno,
              blockHash: null,
              hasFailed: false,
              accountId: mockAccountId,
              senders: [mockAddress],
              recipients: [],
              date: new Date(now * 1000),
              extra: { comment: { isEncrypted: false, text: "" }, explorerHash: hash, lt },
            },
          ],
        },
      ]);
    });

    it("maps an OUT ton transaction as sent, its message having left the account", async () => {
      // The IN transaction will be used as OUT transaction and it will be adjusted
      const transactions: TonTransaction[] = [
        {
          ...tonTransactionResponse.transactions[0],
          in_msg: null,
        },
      ];
      if (tonTransactionResponse.transactions[0].in_msg) {
        transactions[0].out_msgs = [
          { ...tonTransactionResponse.transactions[0].in_msg, source: transactions[0].account },
        ];
      }
      const { now, lt, hash, out_msgs, total_fees, mc_block_seqno } = transactions[0];

      const finalOperation = flatMap(
        transactions,
        mapTxToOps(mockAccountId, mockAddress, tonTransactionResponse.address_book),
      );

      expect(finalOperation).toEqual([
        {
          id: encodeOperationId(mockAccountId, hash, "OUT"),
          hash: out_msgs?.[0].hash,
          type: "OUT",
          value: BigNumber(out_msgs?.[0].value ?? 0),
          // total_fees plus the out message's fwd_fee
          fee: BigNumber(total_fees).plus(266669),
          blockHeight: mc_block_seqno,
          blockHash: null,
          hasFailed: false,
          accountId: mockAccountId,
          senders: [transactions[0].account],
          recipients: ["EQDzd8aeBOU-jqYw_ZSuZjceI5p-F4b7HMprAsUJAtRPbJfg"],
          date: new Date(now * 1000), // now is defined in seconds
          extra: { comment: { isEncrypted: false, text: "" }, explorerHash: hash, lt },
        },
      ]);
    });

    it("should aggregate a multi-output OUT ton transaction into a single ledger operation", () => {
      // Regression for LIVE-35577: a TON transaction can carry more than one outgoing
      // message (e.g. a main transfer plus a small secondary message). These must be
      // aggregated into a single OUT operation instead of throwing.
      const base = tonTransactionResponse.transactions[0];
      const mainRecipient = "0:9220C181A6CFEACD11B7B8F62138DF1BB9CC82B6ED2661D2F5FAEE204B3EFB20";
      const secondaryRecipient =
        "0:D49106E94D5220B7BBFAEBE253151FB7F9E5D1173FF857AE85F947E7EAF3A0D0";
      const addressBook = {
        [mainRecipient]: { user_friendly: "EQCSIMGBps_qzRG3uPYhON8bucyCtu0mYdL1-u4gSz77IK7z" },
        [secondaryRecipient]: {
          user_friendly: "EQDUkQbpTVIgt7v66-JTFR-3-eXRFz_4V66F-Ufn6vOg0KzT",
        },
      };
      const transactions: TonTransaction[] = [{ ...base, in_msg: null, out_msgs: [] }];
      if (base.in_msg) {
        transactions[0].out_msgs = [
          {
            ...base.in_msg,
            source: base.account,
            destination: mainRecipient,
            value: "37300000000",
            hash: "outMsgHashMain",
          },
          {
            ...base.in_msg,
            source: base.account,
            destination: secondaryRecipient,
            value: "323750000",
            hash: "outMsgHashSecondary",
          },
        ];
      }
      const { now, lt, hash, total_fees, mc_block_seqno } = transactions[0];

      const finalOperation = flatMap(
        transactions,
        mapTxToOps(mockAccountId, mockAddress, addressBook),
      );

      expect(finalOperation).toEqual([
        {
          id: encodeOperationId(mockAccountId, hash, "OUT"),
          hash: "outMsgHashMain",
          type: "OUT",
          // 37300000000 + 323750000
          value: BigNumber("37623750000"),
          fee: BigNumber(total_fees).plus(2 * 266669),
          blockHeight: mc_block_seqno,
          blockHash: null,
          hasFailed: false,
          accountId: mockAccountId,
          senders: [transactions[0].account],
          recipients: [
            "EQCSIMGBps_qzRG3uPYhON8bucyCtu0mYdL1-u4gSz77IK7z",
            "EQDUkQbpTVIgt7v66-JTFR-3-eXRFz_4V66F-Ufn6vOg0KzT",
          ],
          date: new Date(now * 1000), // now is defined in seconds
          extra: { comment: { isEncrypted: false, text: "" }, explorerHash: hash, lt },
        },
      ]);
    });

    it("should ignore zero-value out messages when building the OUT operation", () => {
      // The value-bearing message may not be the first one; the OUT operation must be
      // built from the actual value-carrying messages, not blindly from out_msgs[0].
      const base = tonTransactionResponse.transactions[0];
      const valueRecipient = "0:D49106E94D5220B7BBFAEBE253151FB7F9E5D1173FF857AE85F947E7EAF3A0D0";
      const addressBook = {
        [valueRecipient]: { user_friendly: "EQDUkQbpTVIgt7v66-JTFR-3-eXRFz_4V66F-Ufn6vOg0KzT" },
      };
      const transactions: TonTransaction[] = [{ ...base, in_msg: null, out_msgs: [] }];
      if (base.in_msg) {
        transactions[0].out_msgs = [
          {
            ...base.in_msg,
            source: base.account,
            destination: "0:0000000000000000000000000000000000000000000000000000000000000000",
            value: "0",
            hash: "zeroValueHash",
          },
          {
            ...base.in_msg,
            source: base.account,
            destination: valueRecipient,
            value: "5000000",
            hash: "valueHash",
          },
        ];
      }
      const { now, lt, hash, total_fees, mc_block_seqno } = transactions[0];

      const finalOperation = flatMap(
        transactions,
        mapTxToOps(mockAccountId, mockAddress, addressBook),
      );

      expect(finalOperation).toEqual([
        {
          id: encodeOperationId(mockAccountId, hash, "OUT"),
          hash: "valueHash",
          type: "OUT",
          value: BigNumber("5000000"),
          // the zero-value message is forwarded and paid for too
          fee: BigNumber(total_fees).plus(2 * 266669),
          blockHeight: mc_block_seqno,
          blockHash: null,
          hasFailed: false,
          accountId: mockAccountId,
          senders: [transactions[0].account],
          recipients: ["EQDUkQbpTVIgt7v66-JTFR-3-eXRFz_4V66F-Ufn6vOg0KzT"],
          date: new Date(now * 1000), // now is defined in seconds
          extra: { comment: { isEncrypted: false, text: "" }, explorerHash: hash, lt },
        },
      ]);
    });

    it("should deduplicate recipients when several outputs target the same destination", () => {
      const base = tonTransactionResponse.transactions[0];
      const recipient = "0:9220C181A6CFEACD11B7B8F62138DF1BB9CC82B6ED2661D2F5FAEE204B3EFB20";
      const addressBook = {
        [recipient]: { user_friendly: "EQCSIMGBps_qzRG3uPYhON8bucyCtu0mYdL1-u4gSz77IK7z" },
      };
      const transactions: TonTransaction[] = [{ ...base, in_msg: null, out_msgs: [] }];
      if (base.in_msg) {
        transactions[0].out_msgs = [
          {
            ...base.in_msg,
            source: base.account,
            destination: recipient,
            value: "1000000",
            hash: "h1",
          },
          {
            ...base.in_msg,
            source: base.account,
            destination: recipient,
            value: "2000000",
            hash: "h2",
          },
        ];
      }
      const { now, lt, hash, total_fees, mc_block_seqno } = transactions[0];

      const finalOperation = flatMap(
        transactions,
        mapTxToOps(mockAccountId, mockAddress, addressBook),
      );

      expect(finalOperation).toEqual([
        {
          id: encodeOperationId(mockAccountId, hash, "OUT"),
          hash: "h1",
          type: "OUT",
          // 1000000 + 2000000, summed across both messages
          value: BigNumber("3000000"),
          fee: BigNumber(total_fees).plus(2 * 266669),
          blockHeight: mc_block_seqno,
          blockHash: null,
          hasFailed: false,
          accountId: mockAccountId,
          senders: [transactions[0].account],
          // both outputs target the same destination -> a single recipient
          recipients: ["EQCSIMGBps_qzRG3uPYhON8bucyCtu0mYdL1-u4gSz77IK7z"],
          date: new Date(now * 1000), // now is defined in seconds
          extra: { comment: { isEncrypted: false, text: "" }, explorerHash: hash, lt },
        },
      ]);
    });

    it("maps a jetton notification credited by an aborted transaction as received", () => {
      expect(mapTxToOps(mockAccountId, OWNER, {})(asTx(jettonNotifyTx))).toEqual([
        expect.objectContaining({ type: "IN", value: BigNumber(1), hasFailed: false }),
      ]);
    });

    it.each([
      ["a jetton send whose message skipped without aborting", skippedSendTx, OWNER_JETTON_WALLET],
      ["a non-bounceable send max whose message failed and aborted", abortedSendTx, PEER],
    ])(
      "maps %s as a failed fee-only operation, under the signed message hash",
      (_, tx, recipient) => {
        expect(mapTxToOps(mockAccountId, OWNER, {})(asTx(tx))).toEqual([
          {
            id: encodeOperationId(mockAccountId, tx.in_msg.hash, "FEES"),
            hash: tx.in_msg.hash,
            type: "FEES",
            value: BigNumber(tx.total_fees),
            fee: BigNumber(tx.total_fees),
            blockHeight: tx.mc_block_seqno,
            blockHash: null,
            hasFailed: true,
            accountId: mockAccountId,
            senders: [OWNER],
            recipients: [recipient],
            date: new Date(tx.now * 1000),
            extra: { lt: tx.lt, explorerHash: tx.hash, comment: { isEncrypted: false, text: "" } },
          },
        ]);
      },
    );
  });

  describe("mapJettonToOps", () => {
    beforeEach(() => {
      setCryptoAssetsStore({
        findTokenById: async () => undefined,
        findTokenByAddressInCurrency: async (address: string, _currencyId: string) => {
          // The address is converted to lowercase in mapJettonTxToOps
          // jetton_master from fixtures: "0:2F956143C461769579BAEF2E32CC2D7BC18283F40D20BB03E432CD603AC33FFC"
          // Converted to friendly format and lowercased
          if (
            address === "eqavlwfdxgf2lxm67y4yzc17wykd9a0guwpkms1gosm__not" ||
            address.includes("2f956143c461769579baef2e32cc2d7bc18283f40d20bb03e432cd603ac33ffc")
          ) {
            return {
              id: TokenCurrencyIdSchema.parse(
                "ton/jetton/eqavlwfdxgf2lxm67y4yzc17wykd9a0guwpkms1gosm__not",
              ),
              type: "TokenCurrency" as const,
              contractAddress: "EQAVLwfDxGF2LXm67Y4yzC17WYkd9A0gUWPkMS1gOsM__NOT",
              parentCurrencyId: CryptoCurrencyIdSchema.parse("ton"),
              tokenType: "jetton",
              name: "NOT",
              ticker: "NOT",
              units: [
                {
                  name: "NOT",
                  code: "NOT",
                  magnitude: 9,
                },
              ],
            };
          }
          return undefined;
        },
        getTokensSyncHash: async () => "0",
      });
    });

    it("should map an IN ton transaction without total_fees to a ledger operation", async () => {
      const { transaction_hash, amount, transaction_now, transaction_lt } =
        jettonTransferResponse.jetton_transfers[0];

      const jettonOpsMapper = mapJettonTxToOps(
        mockAccountId,
        mockAddress,
        tonTransactionResponse.address_book,
      );
      const finalOperation = (
        await Promise.all(jettonTransferResponse.jetton_transfers.map(jettonOpsMapper))
      ).flat();

      const tokenByCurrencyAddress = `${mockAccountId}+ton%2Fjetton%2Feqavlwfdxgf2lxm67y4yzc17wykd9a0guwpkms1gosm~!underscore!~~!underscore!~not`;
      expect(finalOperation).toEqual([
        {
          id: encodeOperationId(tokenByCurrencyAddress, transaction_hash, "IN"),
          hash: transaction_hash,
          type: "IN",
          value: BigNumber(amount),
          fee: BigNumber(0),
          blockHeight: 1,
          blockHash: null,
          hasFailed: false,
          accountId: tokenByCurrencyAddress,
          senders: ["EQDnqcVSV4S9m2Y9gLAQrDerQktKSx2I1uhs6r5o_H8VT9G-"],
          recipients: [mockAddress],
          date: new Date(transaction_now * 1000), // now is defined in seconds
          extra: {
            comment: { isEncrypted: false, text: "" },
            explorerHash: transaction_hash,
            lt: transaction_lt,
          },
        },
      ]);
    });

    it("should map an OUT jetton transaction to a ledger operation", async () => {
      // The IN jetton transaction will be used as OUT transaction and it will be adjusted
      const jettonTransfers: TonJettonTransfer[] = [
        {
          ...jettonTransferResponse.jetton_transfers[0],
        },
      ];
      jettonTransfers[0].source = jettonTransfers[0].destination;
      jettonTransfers[0].destination = jettonTransferResponse.jetton_transfers[0].source;

      const { transaction_hash, amount, transaction_now, transaction_lt } = jettonTransfers[0];

      const jettonOpsMapper = mapJettonTxToOps(
        mockAccountId,
        mockAddress,
        tonTransactionResponse.address_book,
      );
      const finalOperation = (await Promise.all(jettonTransfers.map(jettonOpsMapper))).flat();

      const tokenByCurrencyAddress = `${mockAccountId}+ton%2Fjetton%2Feqavlwfdxgf2lxm67y4yzc17wykd9a0guwpkms1gosm~!underscore!~~!underscore!~not`;
      expect(finalOperation).toEqual([
        {
          id: encodeOperationId(tokenByCurrencyAddress, transaction_hash, "OUT"),
          hash: transaction_hash,
          type: "OUT",
          value: BigNumber(amount),
          fee: BigNumber(0),
          blockHeight: 1,
          blockHash: null,
          hasFailed: false,
          accountId: tokenByCurrencyAddress,
          recipients: ["EQDnqcVSV4S9m2Y9gLAQrDerQktKSx2I1uhs6r5o_H8VT9G-"],
          senders: [mockAddress],
          date: new Date(transaction_now * 1000), // now is defined in seconds
          extra: {
            comment: { isEncrypted: false, text: "" },
            explorerHash: transaction_hash,
            lt: transaction_lt,
          },
        },
      ]);
    });

    it("maps a send whose delivery was rejected as failed, with the amount it attempted", async () => {
      const ops = await mapJettonTxToOps(
        mockAccountId,
        OWNER,
        {},
        undefined,
        () => true,
      )(jettonOut);

      expect(ops).toEqual([
        expect.objectContaining({
          type: "OUT",
          value: BigNumber(jettonOut.amount),
          hasFailed: true,
        }),
      ]);
    });

    it("maps no operation for a receipt whose delivery was rejected, as nothing arrived", async () => {
      const ops = await mapJettonTxToOps(mockAccountId, OWNER, {}, undefined, () => true)(jettonIn);

      expect(ops).toEqual([]);
    });

    it("maps a send its own jetton wallet rejected as a failed jetton send, under the signed message hash and date", async () => {
      const rejection = rejectedSendTrace.transactions[jettonOut.transaction_hash];
      const transfer = {
        jettonWallet: OWNER_JETTON_WALLET_RAW,
        amount: 5000000000n,
        destination: PEER_RAW,
        comment: "Sending NOT",
        rejection,
      } as unknown as RejectedJettonTransfer;

      const ops = await mapRejectedJettonSendToOps(
        mockAccountId,
        OWNER,
        {},
      )({ tx: asTx(jettonSendTx), master: NOT_MASTER_RAW, transfer });

      expect(ops).toEqual([
        {
          id: encodeOperationId(NOT_ACCOUNT_ID, jettonSendTx.in_msg.hash, "OUT"),
          hash: jettonOut.transaction_hash,
          type: "OUT",
          value: BigNumber(5000000000),
          fee: BigNumber(0),
          blockHeight: 1,
          blockHash: null,
          hasFailed: true,
          accountId: NOT_ACCOUNT_ID,
          senders: [OWNER],
          recipients: [bounceable(PEER_RAW)],
          date: new Date(jettonSendTx.now * 1000),
          extra: {
            lt: jettonOut.transaction_lt,
            explorerHash: jettonOut.transaction_hash,
            comment: { isEncrypted: false, text: "Sending NOT" },
          },
        },
      ]);
    });
  });
});

describe("TON Payload Processing Functions", () => {
  describe("dataToSlice", () => {
    it("should convert base64 string to Slice when it's a valid BOC", () => {
      // Create a Cell from a string and convert to BOC
      const cell = new Builder().storeUint(123, 32).endCell();
      const bocBase64 = cell.toBoc().toString("base64");

      const result = dataToSlice(bocBase64);

      expect(result).toBeInstanceOf(Slice);
      expect(result?.loadUint(32)).toBe(123);
    });

    it("should fallback to BitString when the data is not a valid BOC", () => {
      const invalidBocBase64 = "aW52YWxpZCB0b24gZGF0YQ=="; // "invalid ton data"

      const result = dataToSlice(invalidBocBase64);

      expect(result).toBeInstanceOf(Slice);
    });

    it("should return undefined for non-string input", () => {
      // @ts-expect-error - Testing invalid input
      const result = dataToSlice(null);

      expect(result).toBeUndefined();
    });
  });

  describe("loadSnakeBytes", () => {
    it("should load bytes from a simple slice without refs", () => {
      const cell = new Builder().storeBuffer(Buffer.from("Slice", "utf-8")).endCell();
      const slice = cell.beginParse();

      const result = loadSnakeBytes(slice);

      expect(result.toString("utf-8")).toBe("Slice");
    });

    it("should load bytes from a slice with refs (snake structure)", () => {
      // Create a chain of cells (snake structure)
      const cell2 = new Builder().storeBuffer(Buffer.from(" Data", "utf-8")).endCell();
      const cell1 = new Builder()
        .storeBuffer(Buffer.from("Slice", "utf-8"))
        .storeRef(cell2)
        .endCell();

      const slice = cell1.beginParse();

      const result = loadSnakeBytes(slice);

      expect(result.toString("utf-8")).toBe("Slice Data");
    });

    it("should handle empty slice", () => {
      const cell = new Builder().endCell();
      const slice = cell.beginParse();

      const result = loadSnakeBytes(slice);

      expect(result.length).toBe(0);
    });

    it("should handle slice with multiple refs in chain", () => {
      // Create a longer chain of cells (snake structure)
      const cell3 = new Builder().storeBuffer(Buffer.from("Part3", "utf-8")).endCell();
      const cell2 = new Builder()
        .storeBuffer(Buffer.from("Part2", "utf-8"))
        .storeRef(cell3)
        .endCell();
      const cell1 = new Builder()
        .storeBuffer(Buffer.from("Part1", "utf-8"))
        .storeRef(cell2)
        .endCell();

      const slice = cell1.beginParse();

      const result = loadSnakeBytes(slice);

      expect(result.toString("utf-8")).toBe("Part1Part2Part3");
    });
  });

  describe("decodeForwardPayload", () => {
    it("should return empty string for null payload", () => {
      const result = decodeForwardPayload(null);

      expect(result).toBe("");
    });

    it("should decode a valid payload with opcode 0 containing text", () => {
      // Create a cell with opcode 0 followed by a text string
      const cell = new Builder()
        .storeUint(0, 32) // opcode 0
        .storeBuffer(Buffer.from("This is the comment", "utf-8"))
        .endCell();
      const bocBase64 = cell.toBoc().toString("base64");

      const result = decodeForwardPayload(bocBase64);

      expect(result).toBe("This is the comment");
    });

    it("should return empty string for payloads with non-zero opcode", () => {
      // Create a cell with opcode 1 followed by some data
      const cell = new Builder()
        .storeUint(1, 32) // non-zero opcode
        .storeBuffer(Buffer.from("Should be ignored", "utf-8"))
        .endCell();
      const bocBase64 = cell.toBoc().toString("base64");

      const result = decodeForwardPayload(bocBase64);

      expect(result).toBe("");
    });

    it("should handle payload with unicode characters", () => {
      // Create a cell with opcode 0 followed by a text with unicode
      const cell = new Builder()
        .storeUint(0, 32) // opcode 0
        .storeBuffer(Buffer.from("Unicode: 你好, мир, 🚀", "utf-8"))
        .endCell();
      const bocBase64 = cell.toBoc().toString("base64");

      const result = decodeForwardPayload(bocBase64);

      expect(result).toBe("Unicode: 你好, мир, 🚀");
    });

    it("should handle snake format payloads correctly", () => {
      // Create a chain of cells with opcode 0 followed by a long message
      const cell2 = new Builder()
        .storeBuffer(Buffer.from(" would need multiple cells to store.", "utf-8"))
        .endCell();
      const cell1 = new Builder()
        .storeUint(0, 32) // opcode 0
        .storeBuffer(Buffer.from("This is a very long message that", "utf-8"))
        .storeRef(cell2)
        .endCell();

      const bocBase64 = cell1.toBoc().toString("base64");

      const result = decodeForwardPayload(bocBase64);

      expect(result).toBe("This is a very long message that would need multiple cells to store.");
    });

    it("should handle invalid payloads gracefully by returning empty string", () => {
      // Create an invalid base64 string
      const invalidBase64 = "!@#$%^&*()";

      const result = decodeForwardPayload(invalidBase64);

      expect(result).toBe("");
    });

    it("should handle valid base64 but invalid BOC payloads", () => {
      // Valid base64 but not a valid BOC
      const validBase64NotBoc = "aW52YWxpZCB0b24gZGF0YQ=="; // "invalid ton data" in base64

      const result = decodeForwardPayload(validBase64NotBoc);

      // Should return empty string as it's not a valid Cell
      expect(result).toBe("");
    });
  });
});
