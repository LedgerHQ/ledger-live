import BigNumber from "bignumber.js";
import { log } from "@ledgerhq/logs";
import { getOperationAmountNumber } from "@ledgerhq/ledger-wallet-framework/operation";
import { adaptA4OperationToLiveOperation, fetchA4Operations, withDcRoamRetry } from "./operations";
import { A4HttpError, A4NonNativeFeeError } from "./errors";
import { PaginationIntegrityError } from "../../../../errors";
import { clearA4RegistrationCache, ensureA4Registered } from "./registration";
import type { A4OperationView } from "./types";
import { parseA4Asset } from "./supportedTokens";
import { A4Client } from "./index";

jest.mock("@ledgerhq/logs");

jest.mock("./registration", () => ({
  ensureA4Registered: jest.fn().mockResolvedValue(undefined),
  clearA4RegistrationCache: jest.fn(),
}));

const noEventContext = async () => ({ chain: "ethereum" });

describe("parseA4Asset", () => {
  const standards = ["erc20", "trc10", "trc20"];

  it("returns native for 'native' whatever the supported standards", () => {
    expect(parseA4Asset("native", "0xowner", [])).toEqual({ type: "native" });
  });

  it("parses a 2-segment path whose standard is supported", () => {
    expect(parseA4Asset("erc20.0xcontract", "0xowner", standards)).toEqual({
      type: "erc20",
      assetReference: "0xcontract",
      assetOwner: "0xowner",
    });
  });

  it("parses a 3-segment token-standard path whose standard is supported", () => {
    expect(parseA4Asset("token.trc20.Tcontract", "Towner", standards)).toEqual({
      type: "trc20",
      assetReference: "Tcontract",
      assetOwner: "Towner",
    });
  });

  it("parses a 2-segment path starting with token as the token standard", () => {
    expect(parseA4Asset("token.USDC", "Gowner", ["token"])).toEqual({
      type: "token",
      assetReference: "USDC",
      assetOwner: "Gowner",
    });
  });

  it("ignores a 2-segment path starting with token when the token standard is not listed", () => {
    expect(parseA4Asset("token.USDC", "Gowner", standards)).toBeUndefined();
  });

  it.each([
    ["a standard missing from the list", "bep20.0xcontract"],
    ["an unknown standard", "unknown.reference"],
    ["an unknown token standard", "token.unknown.reference"],
    ["a non-fungible asset with a token id", "erc721.0xcontract.42"],
    ["a single-segment path", "foo"],
  ])("ignores %s", (_name, assetPath) => {
    expect(parseA4Asset(assetPath, "0xowner", standards)).toBeUndefined();
  });

  it("ignores every non-native asset when no standard is supported", () => {
    expect(parseA4Asset("erc20.0xcontract", "0xowner", [])).toBeUndefined();
  });

  it.each([
    ["an extra segment", "erc20.0xcontract.unexpected"],
    ["an extra segment after a token standard", "token.trc20.Tcontract.unexpected"],
    ["an empty reference", "erc20."],
    ["a token standard without reference", "token.trc20"],
  ])("throws on %s of a supported standard", (_name, assetPath) => {
    expect(() => parseA4Asset(assetPath, "0xowner", standards)).toThrow(
      `A4 asset not supported: ${assetPath}`,
    );
  });
});

describe("adaptA4OperationToLiveOperation - unsupported token standard", () => {
  const nftOp = (hash: string): A4OperationView => ({
    block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
    tx: { hash },
    assets: { native: "-21000", "erc721.0xcontract.42": "-1" },
    events: {},
    failed: false,
    fees: "21000",
    feeAsset: "native",
    senders: ["0xaddress"],
    recipients: ["0xrecipient"],
  });

  beforeEach(() => {
    jest.mocked(log).mockClear();
  });

  it("logs once per chain and standard that an asset is ignored", () => {
    const context = { chain: "unsupported-standard-chain" };

    adaptA4OperationToLiveOperation("accountId", "0xaddress", nftOp("0xtx1"), context);
    adaptA4OperationToLiveOperation("accountId", "0xaddress", nftOp("0xtx2"), context);

    expect(jest.mocked(log).mock.calls).toEqual([
      [
        "a4",
        "A4 asset of the token standard erc721 is not supported on this chain, ignoring it",
        {
          level: "warn",
          decision: "asset_standard_unsupported",
          chain: "unsupported-standard-chain",
        },
      ],
    ]);
  });

  it("does not log an asset of a supported standard", () => {
    const op: A4OperationView = { ...nftOp("0xtx3"), assets: { "erc20.0xcontract": "-500" } };

    adaptA4OperationToLiveOperation("accountId", "0xaddress", op, { chain: "supported-chain" }, [
      "erc20",
    ]);

    expect(jest.mocked(log)).not.toHaveBeenCalled();
  });
});

function feeOnly(
  overrides: Partial<A4OperationView>,
  feePart: { address: string; amount: string },
): A4OperationView {
  return {
    block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
    tx: { hash: "0xtxhash" },
    assets: { native: feePart.amount },
    events: {},
    failed: false,
    fees: "21000",
    feeAsset: "native",
    feePayer: "0xaddress",
    senders: ["0xaddress"],
    recipients: ["0xaddress"],
    parts: [
      {
        type: "event",
        address: "0xaddress",
        eventPath: "coin-framework.operations.v0",
        eventData: {},
      },
      { type: "fee", address: feePart.address, asset: "native", amount: feePart.amount },
    ],
    ...overrides,
  };
}

describe("adaptA4OperationToLiveOperation", () => {
  it.each([
    ["a transfer", undefined],
    ["an NFT transfer", "NFT_OUT"],
  ])("rejects %s whose fee is paid in a token", (_case, ledgerOpType) => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", ...(ledgerOpType ? { details: { ledgerOpType } } : {}) },
      assets: { "token.erc20.0xusdt": "-6601" },
      events: {},
      failed: false,
      fees: "1601",
      feeAsset: "token.erc20.0xusdt",
      feePayer: "0xaddress",
    };

    expect(() => adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toThrow(
      A4NonNativeFeeError,
    );
  });

  it("returns [] for NFT_IN", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { ledgerOpType: "NFT_IN" } },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([]);
  });

  it("returns [] for NFT_OUT", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { ledgerOpType: "NFT_OUT" } },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([]);
  });

  it("produces OUT with value = |delta| for native debit (no parts)", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(1021000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: {},
    });
  });

  it("produces IN with value = delta for native credit (no parts)", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { native: "979000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-IN",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "IN",
      value: new BigNumber(979000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: {},
    });
  });

  it("sets value = fee and hasFailed = true for failed tx", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { native: "-1021000" },
      events: {},
      failed: true,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(21000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: true,
      extra: {},
    });
  });

  it("returns [] for failed incoming op", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { native: "500" },
      events: {},
      failed: true,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([]);
  });

  describe("a transaction whose only part for the account is a fee", () => {
    it.each([
      ["a failed transaction", true],
      ["a self-send", false],
    ])("gives one fees operation worth the fee for %s", (_case, failed) => {
      const result = adaptA4OperationToLiveOperation(
        "accountId",
        "0xaddress",
        feeOnly({ failed }, { address: "0xaddress", amount: "-21000" }),
      );
      expect(
        result.map(({ id, type, value, fee, hasFailed }) => ({
          id,
          type,
          value: value.toFixed(),
          fee: fee.toFixed(),
          hasFailed,
        })),
      ).toEqual([
        {
          id: "accountId-0xtxhash-FEES",
          type: "FEES",
          value: "21000",
          fee: "21000",
          hasFailed: failed,
        },
      ]);
    });

    it.each([
      ["a fee paid by another address", { address: "0xother", amount: "-21000" }],
      ["a fee and its refund cancelling out", { address: "0xaddress", amount: "0" }],
      ["a fee part without a number", { address: "0xaddress", amount: "not a number" }],
    ])("gives nothing for %s", (_case, feePart) => {
      expect(
        adaptA4OperationToLiveOperation("accountId", "0xaddress", feeOnly({}, feePart)),
      ).toEqual([]);
    });

    it.each([
      ["a fee refunded to the account", [500], "500"],
      ["a gas fee partly refunded", [-1000, 400], "-600"],
      ["a fee paid in part by the account", [-10000], "-10000"],
    ])("debits the balance by the net of the fee parts for %s", (_case, amounts, expected) => {
      const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", {
        ...feeOnly({ fees: "21000" }, { address: "0xaddress", amount: "0" }),
        parts: amounts.map(amount => ({
          type: "fee" as const,
          address: "0xaddress",
          asset: "native",
          amount: String(amount),
        })),
      });
      expect([result.type, getOperationAmountNumber(result).toFixed()]).toEqual(["FEES", expected]);
    });

    it.each(["DELEGATE", "BOND", "IN", "REWARD", "NONE", "NFT_OUT", "NFT_IN"])(
      "gives a fees operation whatever the operation type %s of the transaction",
      ledgerOpType => {
        const [result] = adaptA4OperationToLiveOperation(
          "accountId",
          "0xaddress",
          feeOnly(
            { failed: true, tx: { hash: "0xtxhash", details: { ledgerOpType } } },
            { address: "0xaddress", amount: "-21000" },
          ),
        );
        expect([result.type, getOperationAmountNumber(result).toFixed()]).toEqual([
          "FEES",
          "-21000",
        ]);
      },
    );

    it("adds no fee operation next to a transfer", () => {
      const result = adaptA4OperationToLiveOperation(
        "accountId",
        "0xaddress",
        feeOnly(
          {
            parts: [
              { type: "transfer", address: "0xaddress", asset: "native", amount: "-1000000" },
              { type: "fee", address: "0xaddress", asset: "native", amount: "-21000" },
            ],
          },
          { address: "0xaddress", amount: "-1021000" },
        ),
      );
      expect(result.map(({ type, value }) => [type, value.toFixed()])).toEqual([
        ["OUT", "1021000"],
      ]);
    });
  });

  it("passes through known ledgerOpType regardless of delta sign", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { ledgerOpType: "DELEGATE" } },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-DELEGATE",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "DELEGATE",
      value: new BigNumber(1021000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { ledgerOpType: "DELEGATE" },
    });
  });

  it("falls back to NONE for unknown ledgerOpType", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { ledgerOpType: "CLAIM_REWARD" } },
      assets: { native: "0" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-NONE",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "NONE",
      value: new BigNumber(0),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { ledgerOpType: "CLAIM_REWARD" },
    });
  });

  it("sets extra.memo from tx.details", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { memo: "hello" } },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(1021000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { memo: "hello" },
    });
  });

  it("sets extra.internal from tx.details", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { internal: true } },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(1021000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { internal: true },
    });
  });

  it("sets extra.feePayer from a4Op.feePayer", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      feePayer: "0xpayer",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(1021000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { feePayer: "0xpayer" },
    });
  });

  it("sets assetReference and assetOwner for token assets", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { native: "-21000", "erc20.0xcontract": "-500" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [nativeOp, tokenOp] = adaptA4OperationToLiveOperation(
      "accountId",
      "0xaddress",
      op,
      undefined,
      ["erc20"],
    );
    expect(nativeOp).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(21000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: {},
    });
    expect(tokenOp).toEqual({
      id: "accountId-0xtxhash-OUT-i1",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(500),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { assetReference: "0xcontract", assetOwner: "0xaddress" },
    });
  });

  it("produces only OUT from transfer part; skips fee part", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: {},
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      parts: [
        { type: "transfer", address: "0xaddress", asset: "native", amount: "-1000000" },
        { type: "fee", address: "0xaddress", asset: "native", amount: "-21000" },
      ],
    };
    const result = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual([
      {
        id: "accountId-0xtxhash-OUT",
        hash: "0xtxhash",
        accountId: "accountId",
        type: "OUT",
        value: new BigNumber(1021000),
        fee: new BigNumber(21000),
        blockHash: "0xblockhash",
        blockHeight: 1000,
        senders: ["0xaddress"],
        recipients: ["0xrecipient"],
        date: new Date("2024-01-01T00:00:00Z"),
        transactionSequenceNumber: undefined,
        hasFailed: false,
        extra: {},
      },
    ]);
  });

  it("gives a negative value to a native credit of an outgoing-like operation", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { ledgerOpType: "CONTRACT_CALL" } },
      assets: {},
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xcontract"],
      parts: [
        { type: "transfer", address: "0xaddress", asset: "native", amount: "1000000" },
        { type: "fee", address: "0xaddress", asset: "native", amount: "-21000" },
      ],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result.type).toBe("CONTRACT_CALL");
    expect(result.value).toEqual(new BigNumber(-979000));
  });

  it("skips parts belonging to a different address", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: {},
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      parts: [
        { type: "transfer", address: "0xother", asset: "native", amount: "-1000000" },
        { type: "transfer", address: "0xaddress", asset: "native", amount: "1000000" },
      ],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([
      {
        id: "accountId-0xtxhash-IN",
        hash: "0xtxhash",
        accountId: "accountId",
        type: "IN",
        value: new BigNumber(1000000),
        fee: new BigNumber(21000),
        blockHash: "0xblockhash",
        blockHeight: 1000,
        senders: ["0xaddress"],
        recipients: ["0xrecipient"],
        date: new Date("2024-01-01T00:00:00Z"),
        transactionSequenceNumber: undefined,
        hasFailed: false,
        extra: {},
      },
    ]);
  });

  it("matches a checksummed EVM address against the lowercase address of a part", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: {},
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0x137cb526bccdd996b6af83b4e96b5d71fb28aff6"],
      recipients: ["0xd8da6bf26964af9d7eed9e03e53415d37aa96045"],
      parts: [
        {
          type: "transfer",
          address: "0xd8da6bf26964af9d7eed9e03e53415d37aa96045",
          asset: "native",
          amount: "1000000",
        },
      ],
    };
    expect(
      adaptA4OperationToLiveOperation(
        "accountId",
        "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
        op,
      ),
    ).toEqual([expect.objectContaining({ type: "IN", value: new BigNumber(1000000) })]);
  });

  it("keeps the case of a non-EVM address when matching a part", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: {},
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"],
      recipients: ["TLsV52sRDL79HXGGm9yzwKibb6BeruhUzy"],
      parts: [
        {
          type: "transfer",
          address: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
          asset: "native",
          amount: "1000000",
        },
      ],
    };
    expect(
      adaptA4OperationToLiveOperation("accountId", "tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t", op),
    ).toEqual([]);
  });

  it("skips ERC-721 transfer parts", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { "erc721.0xcontract.42": "-1" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0x0000000000000000000000000000000000000000"],
      parts: [
        { type: "transfer", address: "0xaddress", asset: "erc721.0xcontract.42", amount: "-1" },
      ],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([]);
  });

  it("skips ERC-1155 transfer parts", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { "erc1155.0xcontract.7": "5" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xother"],
      recipients: ["0xaddress"],
      parts: [
        { type: "transfer", address: "0xaddress", asset: "erc1155.0xcontract.7", amount: "5" },
      ],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([]);
  });

  it("keeps the native part of a transaction that also moves an NFT", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { native: "-1000000", "erc721.0xcontract.42": "-1" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      parts: [
        { type: "transfer", address: "0xaddress", asset: "native", amount: "-1000000" },
        { type: "transfer", address: "0xaddress", asset: "erc721.0xcontract.42", amount: "-1" },
      ],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([
      expect.objectContaining({ type: "OUT", value: new BigNumber(1021000) }),
    ]);
  });

  it("skips NFT assets when there are no parts", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { native: "-1000000", "erc721.0xcontract.42": "-1" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([
      expect.objectContaining({ type: "OUT", value: new BigNumber(1000000) }),
    ]);
  });

  it("skips event parts", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: {},
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      parts: [
        { type: "event", address: "0xaddress", eventPath: "Transfer", eventData: {} },
        { type: "transfer", address: "0xaddress", asset: "native", amount: "-1000000" },
      ],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([
      {
        id: "accountId-0xtxhash-OUT",
        hash: "0xtxhash",
        accountId: "accountId",
        type: "OUT",
        value: new BigNumber(1021000),
        fee: new BigNumber(21000),
        blockHash: "0xblockhash",
        blockHeight: 1000,
        senders: ["0xaddress"],
        recipients: ["0xrecipient"],
        date: new Date("2024-01-01T00:00:00Z"),
        transactionSequenceNumber: undefined,
        hasFailed: false,
        extra: {},
      },
    ]);
  });

  it("defaults senders and recipients to [] when absent", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: { native: "-1000" },
      events: {},
      failed: false,
      fees: "0",
      feeAsset: "native",
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(1000),
      fee: new BigNumber(0),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: [],
      recipients: [],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: {},
    });
  });

  it("sets extra.stake from tx.details.stake", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { stake: { address: "0xstaker", amount: 1000000 } } },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(1021000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { stake: { address: "0xstaker", amount: new BigNumber(1000000) } },
    });
  });

  it("falls back to BigNumber(0) for stake with non-numeric amount", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { stake: { address: "0xstaker", amount: "not-a-number" } } },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(1021000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { stake: { address: "0xstaker", amount: new BigNumber(0) } },
    });
  });

  it("sets extra.familyExtra from tx.details.familyExtra", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash", details: { familyExtra: { pagingToken: "cursor123" } } },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(1021000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { familyExtra: { pagingToken: "cursor123" } },
    });
  });

  it("sets extra.assetAmount, assetSenders, assetRecipients from tx.details", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: {
        hash: "0xtxhash",
        details: {
          assetAmount: "500",
          assetSenders: ["0xsender1"],
          assetRecipients: ["0xrecip1"],
        },
      },
      assets: { "erc20.0xcontract": "-500" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op, undefined, [
      "erc20",
    ]);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(500),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: {
        assetAmount: "500",
        assetSenders: ["0xsender1"],
        assetRecipients: ["0xrecip1"],
        assetReference: "0xcontract",
        assetOwner: "0xaddress",
      },
    });
  });

  it("uses parentSenders/parentRecipients from tx.details for op senders and extra", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: {
        hash: "0xtxhash",
        details: {
          parentSenders: ["0xparent-sender"],
          parentRecipients: ["0xparent-recipient"],
        },
      },
      assets: { native: "-1021000" },
      events: {},
      failed: false,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(1021000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xparent-sender"],
      recipients: ["0xparent-recipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: false,
      extra: { parentSenders: ["0xparent-sender"], parentRecipients: ["0xparent-recipient"] },
    });
  });

  it("sets value = fee for failed outgoing tx in parts path", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: {},
      events: {},
      failed: true,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      parts: [{ type: "transfer", address: "0xaddress", asset: "native", amount: "-1000000" }],
    };
    const [result] = adaptA4OperationToLiveOperation("accountId", "0xaddress", op);
    expect(result).toEqual({
      id: "accountId-0xtxhash-OUT",
      hash: "0xtxhash",
      accountId: "accountId",
      type: "OUT",
      value: new BigNumber(21000),
      fee: new BigNumber(21000),
      blockHash: "0xblockhash",
      blockHeight: 1000,
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      date: new Date("2024-01-01T00:00:00Z"),
      transactionSequenceNumber: undefined,
      hasFailed: true,
      extra: {},
    });
  });

  it("skips failed incoming op in parts path", () => {
    const op: A4OperationView = {
      block: { hash: "0xblockhash", height: 1000, time: "2024-01-01T00:00:00Z" },
      tx: { hash: "0xtxhash" },
      assets: {},
      events: {},
      failed: true,
      fees: "21000",
      feeAsset: "native",
      senders: ["0xaddress"],
      recipients: ["0xrecipient"],
      parts: [{ type: "transfer", address: "0xaddress", asset: "native", amount: "1000000" }],
    };
    expect(adaptA4OperationToLiveOperation("accountId", "0xaddress", op)).toEqual([]);
  });
});

describe("fetchA4Operations", () => {
  const makeA4Op = (hash: string): A4OperationView => ({
    block: { hash: "0xblock", height: 100, time: "2024-01-01T00:00:00Z" },
    tx: { hash },
    assets: { native: "500" },
    events: {},
    failed: false,
    fees: "0",
    feeAsset: "native",
  });

  let client: A4Client;
  let listOperationsSpy: jest.SpyInstance;

  beforeEach(() => {
    client = new A4Client("https://a4.test", "ethereum");
    listOperationsSpy = jest.spyOn(client, "listOperations");
    jest.mocked(clearA4RegistrationCache).mockReset();
    jest.mocked(ensureA4Registered).mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    listOperationsSpy.mockRestore();
  });

  it("drains all pages and returns ops from each", async () => {
    listOperationsSpy
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx1")], nextToken: "page2" },
        version: undefined,
      })
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx2")], nextToken: undefined },
        version: undefined,
      });

    const { operations: ops, bounded } = await fetchA4Operations(client, "a4AccountId", {
      liveAccountId: "liveAccountId",
      address: "0xaddress",
      chain: "ethereum",
      minHeight: 0,
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
      loadEventContext: noEventContext,
    });

    expect(ops).toEqual([
      expect.objectContaining({ hash: "0xtx1" }),
      expect.objectContaining({ hash: "0xtx2" }),
    ]);
    expect(bounded).toBe(false);
  });

  it("fails on a transaction that pays its fee in a token, so the sync reads the coin module", async () => {
    listOperationsSpy.mockResolvedValueOnce({
      data: {
        items: [makeA4Op("0xtx1"), { ...makeA4Op("0xtx2"), feeAsset: "token.erc20.0xusdt" }],
        nextToken: undefined,
      },
      version: undefined,
    });

    await expect(
      fetchA4Operations(client, "a4AccountId", {
        liveAccountId: "liveAccountId",
        address: "0xaddress",
        chain: "ethereum",
        minHeight: 0,
        maxDcRoamRetries: 5,
        supportedTokens: ["erc20"],
        loadEventContext: noEventContext,
      }),
    ).rejects.toThrow("A4 transaction 0xtx2 pays its fee in token.erc20.0xusdt");
    expect(jest.mocked(clearA4RegistrationCache)).not.toHaveBeenCalled();
  });

  it("bounds on adapted operations, not raw transactions, so a fanned-out transaction stops the walk on its own page", async () => {
    // One transaction with 4 assets adapts to 4 operations (`buildOpsFromAssets`, one per asset).
    // Paginating raw views would see 2 raw items on this page -- under `maxOperations = 3`, well
    // below the bound -- and fetch a second page regardless of the 5 operations the page actually
    // produces. Paginating adapted operations sees 5 >= 3 and stops here instead.
    listOperationsSpy.mockResolvedValueOnce({
      data: {
        items: [
          {
            ...makeA4Op("0xtx-a"),
            block: { hash: "0xblock", height: 100, time: "2024-01-01T00:00:00Z" },
          },
          {
            ...makeA4Op("0xtx-b"),
            block: { hash: "0xblock-99", height: 99, time: "2023-12-31T23:59:48Z" },
            assets: {
              "token.erc20.0xa": "10",
              "token.erc20.0xb": "20",
              "token.erc20.0xc": "30",
              "token.erc20.0xd": "40",
            },
          },
        ],
        nextToken: "page2",
      },
      version: undefined,
    });

    const { operations: ops, bounded } = await fetchA4Operations(client, "a4AccountId", {
      liveAccountId: "liveAccountId",
      address: "0xaddress",
      chain: "ethereum",
      minHeight: 0,
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
      loadEventContext: noEventContext,
      maxOperations: 3,
    });

    // The lowest block on the page (0xtx-b, height 99) is the one a page boundary could have cut
    // in half, so it is dropped whole -- leaving only 0xtx-a's single operation. What matters here
    // is that the walk never asks for a second page: proof that 5 adapted operations, not 2 raw
    // transactions, is what tripped the bound.
    expect(ops).toEqual([expect.objectContaining({ hash: "0xtx-a" })]);
    expect(listOperationsSpy).toHaveBeenCalledTimes(1);
    expect(bounded).toBe(true);
  });

  it("sends the resolved page size on every request, not just the first", async () => {
    // `size` bounds one response, `maxOperations` bounds the walk. Without the first, a single
    // A4 response can materialise in full before the walk gets a say -- the same distinction the
    // delegate path makes between `limit` and the bound.
    listOperationsSpy
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx1")], nextToken: "page2" },
        version: undefined,
      })
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx2")], nextToken: undefined },
        version: undefined,
      });

    await fetchA4Operations(client, "a4AccountId", {
      liveAccountId: "liveAccountId",
      address: "0xaddress",
      chain: "ethereum",
      minHeight: 0,
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
      loadEventContext: noEventContext,
      maxOperations: 200,
      pageSize: 100,
    });

    expect(listOperationsSpy).toHaveBeenCalledTimes(2);
    for (const call of listOperationsSpy.mock.calls) {
      expect(call[1]).toEqual(expect.objectContaining({ size: 100 }));
    }
  });

  it("omits size when no page size is resolved, leaving A4 its own default", async () => {
    listOperationsSpy.mockResolvedValueOnce({
      data: { items: [makeA4Op("0xtx1")], nextToken: undefined },
      version: undefined,
    });

    await fetchA4Operations(client, "a4AccountId", {
      liveAccountId: "liveAccountId",
      address: "0xaddress",
      chain: "ethereum",
      minHeight: 0,
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
      loadEventContext: noEventContext,
    });

    expect(listOperationsSpy.mock.calls[0][1]).not.toHaveProperty("size");
  });

  it("throws on 5xx so the caller can fall back to the delegate", async () => {
    listOperationsSpy.mockRejectedValueOnce(new A4HttpError("server error", 500));

    await expect(
      fetchA4Operations(client, "a4AccountId", {
        liveAccountId: "liveAccountId",
        address: "0xaddress",
        chain: "ethereum",
        minHeight: 0,
        maxDcRoamRetries: 5,
        supportedTokens: ["erc20"],
        loadEventContext: noEventContext,
      }),
    ).rejects.toThrow(A4HttpError);
    expect(jest.mocked(ensureA4Registered)).not.toHaveBeenCalled();
  });

  it("throws on 422 so the caller can fall back to the delegate", async () => {
    listOperationsSpy.mockRejectedValueOnce(new A4HttpError("account not ready", 422));

    await expect(
      fetchA4Operations(client, "a4AccountId", {
        liveAccountId: "liveAccountId",
        address: "0xaddress",
        chain: "ethereum",
        minHeight: 0,
        maxDcRoamRetries: 5,
        supportedTokens: ["erc20"],
        loadEventContext: noEventContext,
      }),
    ).rejects.toThrow(A4HttpError);
    expect(jest.mocked(ensureA4Registered)).not.toHaveBeenCalled();
  });

  it("rethrows a stalled cursor as a PaginationIntegrityError, not an A4HttpError, and does not treat it as a DC roam", async () => {
    // Goes through the real walk and the real `withDcRoamRetry`: the caller logs a malformed A4
    // history apart from a transport failure by this type, and normalising it would erase it.
    listOperationsSpy
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx1")], nextToken: "p1" },
        version: undefined,
      })
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx2")], nextToken: "p1" },
        version: undefined,
      });

    await expect(
      fetchA4Operations(client, "a4AccountId", {
        liveAccountId: "liveAccountId",
        address: "0xaddress",
        chain: "ethereum",
        minHeight: 0,
        maxDcRoamRetries: 5,
        supportedTokens: ["erc20"],
        loadEventContext: noEventContext,
      }),
    ).rejects.toBeInstanceOf(PaginationIntegrityError);
    expect(listOperationsSpy).toHaveBeenCalledTimes(2);
    expect(jest.mocked(clearA4RegistrationCache)).not.toHaveBeenCalled();
    expect(jest.mocked(ensureA4Registered)).not.toHaveBeenCalled();
  });

  it("on 412: clears the registration cache, re-registers on the new DC, retries from page 1, returns ops", async () => {
    listOperationsSpy
      .mockRejectedValueOnce(new A4HttpError("precondition failed", 412))
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx1")], nextToken: undefined },
        version: undefined,
      });

    const { operations: ops } = await fetchA4Operations(client, "a4AccountId", {
      liveAccountId: "liveAccountId",
      address: "0xaddress",
      chain: "ethereum",
      minHeight: 0,
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
      loadEventContext: noEventContext,
    });

    expect(jest.mocked(clearA4RegistrationCache)).toHaveBeenCalledTimes(1);
    expect(jest.mocked(ensureA4Registered)).toHaveBeenCalledTimes(1);
    expect(jest.mocked(ensureA4Registered)).toHaveBeenCalledWith(
      client,
      "a4AccountId",
      ["0xaddress"],
      "ethereum",
    );
    expect(ops).toEqual([expect.objectContaining({ hash: "0xtx1" })]);
  });

  it("on 412: rethrows if the retry also fails, so the caller falls back to the delegate", async () => {
    listOperationsSpy
      .mockRejectedValueOnce(new A4HttpError("precondition failed", 412))
      .mockRejectedValueOnce(new A4HttpError("precondition failed", 412));

    await expect(
      fetchA4Operations(client, "a4AccountId", {
        liveAccountId: "liveAccountId",
        address: "0xaddress",
        chain: "ethereum",
        minHeight: 0,
        maxDcRoamRetries: 1,
        supportedTokens: ["erc20"],
        loadEventContext: noEventContext,
      }),
    ).rejects.toThrow(A4HttpError);
    expect(jest.mocked(clearA4RegistrationCache)).toHaveBeenCalledTimes(1);
    expect(jest.mocked(ensureA4Registered)).toHaveBeenCalledTimes(1);
  });

  it("on 412 mid-pagination: discards partial results and restarts from page 1 after re-registration", async () => {
    listOperationsSpy
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx1")], nextToken: "page2" },
        version: undefined,
      })
      .mockRejectedValueOnce(new A4HttpError("precondition failed", 412))
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx1")], nextToken: undefined },
        version: undefined,
      });

    const { operations: ops } = await fetchA4Operations(client, "a4AccountId", {
      liveAccountId: "liveAccountId",
      address: "0xaddress",
      chain: "ethereum",
      minHeight: 0,
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
      loadEventContext: noEventContext,
    });

    expect(listOperationsSpy).toHaveBeenCalledTimes(3);
    expect(jest.mocked(clearA4RegistrationCache)).toHaveBeenCalledTimes(1);
    expect(jest.mocked(ensureA4Registered)).toHaveBeenCalledTimes(1);
    expect(ops).toEqual([expect.objectContaining({ hash: "0xtx1" })]);
  });

  it("continues draining pages when a page contains only NFT ops (all adapted to [])", async () => {
    const nftOp: A4OperationView = {
      ...makeA4Op("0xtx-nft"),
      tx: { hash: "0xtx-nft", details: { ledgerOpType: "NFT_IN" } },
    };

    listOperationsSpy
      .mockResolvedValueOnce({
        data: { items: [nftOp], nextToken: "page2" },
        version: undefined,
      })
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx-eth")], nextToken: undefined },
        version: undefined,
      });

    const { operations: ops } = await fetchA4Operations(client, "a4AccountId", {
      liveAccountId: "liveAccountId",
      address: "0xaddress",
      chain: "ethereum",
      minHeight: 0,
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
      loadEventContext: noEventContext,
    });

    expect(listOperationsSpy).toHaveBeenCalledTimes(2);
    expect(ops).toEqual([expect.objectContaining({ hash: "0xtx-eth" })]);
  });

  it("on two consecutive 412 roams followed by success: retries twice and returns ops", async () => {
    listOperationsSpy
      .mockRejectedValueOnce(new A4HttpError("precondition failed", 412))
      .mockRejectedValueOnce(new A4HttpError("precondition failed", 412))
      .mockResolvedValueOnce({
        data: { items: [makeA4Op("0xtx1")], nextToken: undefined },
        version: undefined,
      });

    const { operations: ops } = await fetchA4Operations(client, "a4AccountId", {
      liveAccountId: "liveAccountId",
      address: "0xaddress",
      chain: "ethereum",
      minHeight: 0,
      maxDcRoamRetries: 5,
      supportedTokens: ["erc20"],
      loadEventContext: noEventContext,
    });

    expect(jest.mocked(clearA4RegistrationCache)).toHaveBeenCalledTimes(2);
    expect(jest.mocked(ensureA4Registered)).toHaveBeenCalledTimes(2);
    expect(ops).toEqual([expect.objectContaining({ hash: "0xtx1" })]);
  });

  it("rethrows when maxDcRoamRetries is exhausted", async () => {
    listOperationsSpy.mockRejectedValue(new A4HttpError("precondition failed", 412));

    await expect(
      fetchA4Operations(client, "a4AccountId", {
        liveAccountId: "liveAccountId",
        address: "0xaddress",
        chain: "ethereum",
        minHeight: 0,
        maxDcRoamRetries: 2,
        supportedTokens: ["erc20"],
        loadEventContext: noEventContext,
      }),
    ).rejects.toThrow(A4HttpError);
    expect(jest.mocked(clearA4RegistrationCache)).toHaveBeenCalledTimes(2);
    expect(jest.mocked(ensureA4Registered)).toHaveBeenCalledTimes(2);
    expect(listOperationsSpy).toHaveBeenCalledTimes(3);
  });
});

describe("withDcRoamRetry", () => {
  let client: A4Client;

  beforeEach(() => {
    client = new A4Client("https://a4.test", "ethereum");
    jest.mocked(clearA4RegistrationCache).mockReset();
    jest.mocked(ensureA4Registered).mockReset().mockResolvedValue(undefined);
  });

  it("returns the result of fn on first success", async () => {
    const fn = jest.fn().mockResolvedValue("ok");
    const result = await withDcRoamRetry(client, "a4id", "0xaddr", "ethereum", fn, 5);
    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(1);
    expect(jest.mocked(clearA4RegistrationCache)).not.toHaveBeenCalled();
  });

  it("rethrows non-412 errors immediately without retrying", async () => {
    const fn = jest.fn().mockRejectedValue(new A4HttpError("server error", 500));
    await expect(withDcRoamRetry(client, "a4id", "0xaddr", "ethereum", fn, 5)).rejects.toThrow(
      A4HttpError,
    );
    expect(fn).toHaveBeenCalledTimes(1);
    expect(jest.mocked(clearA4RegistrationCache)).not.toHaveBeenCalled();
  });

  it("retries on 412 up to maxRetries times, then rethrows", async () => {
    const fn = jest.fn().mockRejectedValue(new A4HttpError("precondition failed", 412));
    await expect(withDcRoamRetry(client, "a4id", "0xaddr", "ethereum", fn, 3)).rejects.toThrow(
      A4HttpError,
    );
    expect(fn).toHaveBeenCalledTimes(4);
    expect(jest.mocked(clearA4RegistrationCache)).toHaveBeenCalledTimes(3);
    expect(jest.mocked(ensureA4Registered)).toHaveBeenCalledTimes(3);
  });

  it("returns result when fn succeeds after one 412", async () => {
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new A4HttpError("precondition failed", 412))
      .mockResolvedValueOnce("recovered");
    const result = await withDcRoamRetry(client, "a4id", "0xaddr", "ethereum", fn, 5);
    expect(result).toBe("recovered");
    expect(fn).toHaveBeenCalledTimes(2);
    expect(jest.mocked(clearA4RegistrationCache)).toHaveBeenCalledTimes(1);
    expect(jest.mocked(ensureA4Registered)).toHaveBeenCalledWith(
      client,
      "a4id",
      ["0xaddr"],
      "ethereum",
    );
  });

  it("with maxRetries=0 rethrows on first 412 without re-registering", async () => {
    const fn = jest.fn().mockRejectedValue(new A4HttpError("precondition failed", 412));
    await expect(withDcRoamRetry(client, "a4id", "0xaddr", "ethereum", fn, 0)).rejects.toThrow(
      A4HttpError,
    );
    expect(fn).toHaveBeenCalledTimes(1);
    expect(jest.mocked(clearA4RegistrationCache)).not.toHaveBeenCalled();
  });
});
