import * as v8 from "v8";
import type { TransactionIntent } from "@ledgerhq/coin-module-framework/api/index";
import { makePaymentTxnWithSuggestedParamsFromObject } from "algosdk";
import * as network from "../network";
import type { AlgorandMemo } from "../types";
import { craftTransaction, craftOptInTransaction, craftApiTransaction } from "./craftTransaction";

jest.mock("../network");
import { mockAlgorandConfig, mockAlgorandContext } from "../test/context";

jest.mock("algosdk", () => ({
  base64ToBytes: jest.fn((s: string) => Buffer.from(s, "base64")),
  encodeMsgpack: jest.fn((obj: unknown) => v8.serialize(obj)),
  makePaymentTxnWithSuggestedParamsFromObject: jest.fn(
    ({
      sender,
      receiver,
      amount,
      note,
    }: {
      sender: string;
      receiver: string;
      amount: number;
      note?: Uint8Array;
      suggestedParams: unknown;
    }) => ({
      amt: amount,
      fee: 1000,
      fv: 1000,
      lv: 2000,
      snd: Buffer.from(sender),
      rcv: Buffer.from(receiver),
      type: "pay",
      ...(note ? { note: Buffer.from(note) } : {}),
    }),
  ),
  makeAssetTransferTxnWithSuggestedParamsFromObject: jest.fn(
    ({
      sender,
      receiver,
      amount,
      assetIndex,
      note,
    }: {
      sender: string;
      receiver: string;
      amount: number;
      assetIndex: number;
      note?: Uint8Array;
      suggestedParams: unknown;
    }) => ({
      amt: amount,
      fee: 1000,
      fv: 1000,
      lv: 2000,
      snd: Buffer.from(sender),
      arcv: Buffer.from(receiver),
      xaid: assetIndex,
      type: "axfer",
      ...(note ? { note: Buffer.from(note) } : {}),
    }),
  ),
}));

const mockGetTransactionParams = network.getTransactionParams as jest.MockedFunction<
  typeof network.getTransactionParams
>;

function decodeTxPayload(serializedTransaction: string) {
  return v8.deserialize(Buffer.from(serializedTransaction, "hex")) as Record<string, unknown>;
}

describe("craftTransaction", () => {
  const defaultParams = {
    fee: 0,
    minFee: 1000,
    firstRound: 1000,
    lastRound: 2000,
    genesisHash: "SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=",
    genesisID: "mainnet-v1.0",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetTransactionParams.mockResolvedValue(defaultParams);
  });

  it("should craft a native ALGO payment with correct amount, fee and type", async () => {
    const input = {
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
    };

    const result = await craftTransaction(mockAlgorandConfig, input);

    expect(result.serializedTransaction).toMatch(/^[a-f0-9]+$/i);

    const decoded = decodeTxPayload(result.serializedTransaction);
    expect(decoded.type).toBe("pay");
    expect(decoded.amt).toBe(1000000n);
    expect(decoded.fee).toBe(1000);
    expect(Buffer.from(decoded.snd as Uint8Array).toString()).toBe("SENDER_ADDR");
    expect(Buffer.from(decoded.rcv as Uint8Array).toString()).toBe("RECIPIENT_ADDR");
  });

  it("should craft an ASA transfer with correct assetId and amount", async () => {
    const input = {
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 100n,
      assetId: "12345",
    };

    const result = await craftTransaction(mockAlgorandConfig, input);

    const decoded = decodeTxPayload(result.serializedTransaction);
    expect(decoded.type).toBe("axfer");
    expect(decoded.amt).toBe(100n);
    expect(decoded.xaid).toBe(12345);
    expect(Buffer.from(decoded.snd as Uint8Array).toString()).toBe("SENDER_ADDR");
    expect(Buffer.from(decoded.arcv as Uint8Array).toString()).toBe("RECIPIENT_ADDR");
  });

  it("keeps every unit of an ASA amount above the safe integer range", async () => {
    const result = await craftTransaction(mockAlgorandConfig, {
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 9_007_199_254_740_993n,
      assetId: "12345",
    });

    expect(decodeTxPayload(result.serializedTransaction).amt).toBe(9_007_199_254_740_993n);
  });

  it("should include memo as note in the payload", async () => {
    const input = {
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
      memo: "Test payment",
    };

    const result = await craftTransaction(mockAlgorandConfig, input);

    const decoded = decodeTxPayload(result.serializedTransaction);
    expect(Buffer.from(decoded.note as Uint8Array).toString()).toBe("Test payment");
  });

  it("should omit note when no memo is provided", async () => {
    const input = {
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
    };

    const result = await craftTransaction(mockAlgorandConfig, input);

    const decoded = decodeTxPayload(result.serializedTransaction);
    expect(decoded.note).toBeUndefined();
  });

  it("should also expose txPayload with matching attributes", async () => {
    const input = {
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 500000n,
    };

    const result = await craftTransaction(mockAlgorandConfig, input);

    expect(result.txPayload.amt).toBe(500000n);
    expect(result.txPayload.type).toBe("pay");
    expect(result.txPayload.fee).toBe(1000);
  });

  it("should fetch transaction params from network", async () => {
    await craftTransaction(mockAlgorandConfig, {
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
    });

    expect(mockGetTransactionParams).toHaveBeenCalledTimes(1);
  });
});

describe("craftOptInTransaction", () => {
  const defaultParams = {
    fee: 0,
    minFee: 1000,
    firstRound: 1000,
    lastRound: 2000,
    genesisHash: "SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=",
    genesisID: "mainnet-v1.0",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetTransactionParams.mockResolvedValue(defaultParams);
  });

  it("should craft an opt-in with 0 amount and assetId", async () => {
    const sender = "SENDER_ADDR";
    const assetId = "12345";

    const result = await craftOptInTransaction(mockAlgorandConfig, sender, assetId);

    const decoded = decodeTxPayload(result.serializedTransaction);
    expect(decoded.type).toBe("axfer");
    expect(decoded.amt).toBe(0n);
    expect(decoded.xaid).toBe(12345);
    expect(Buffer.from(decoded.snd as Uint8Array).toString()).toBe(sender);
    expect(Buffer.from(decoded.arcv as Uint8Array).toString()).toBe(sender);
  });
});

describe("craftApiTransaction", () => {
  const defaultParams = {
    fee: 0,
    minFee: 1000,
    firstRound: 1000,
    lastRound: 2000,
    genesisHash: "SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=",
    genesisID: "mainnet-v1.0",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetTransactionParams.mockResolvedValue(defaultParams);
  });

  it("should craft a native ALGO transaction matching the intent", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
      asset: { type: "native" },
    };

    const result = await craftApiTransaction(mockAlgorandContext, intent);

    expect(result.transaction).toMatch(/^[a-f0-9]+$/i);

    const decoded = decodeTxPayload(result.transaction);
    expect(decoded.type).toBe("pay");
    expect(decoded.amt).toBe(1000000n);
    expect(Buffer.from(decoded.snd as Uint8Array).toString()).toBe(intent.sender);
    expect(Buffer.from(decoded.rcv as Uint8Array).toString()).toBe(intent.recipient);
  });

  it("should craft an ASA transaction matching the intent", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 500n,
      asset: { type: "asa", assetReference: "12345" },
    };

    const result = await craftApiTransaction(mockAlgorandContext, intent);

    const decoded = decodeTxPayload(result.transaction);
    expect(decoded.type).toBe("axfer");
    expect(decoded.amt).toBe(500n);
    expect(decoded.xaid).toBe(12345);
    expect(Buffer.from(decoded.snd as Uint8Array).toString()).toBe(intent.sender);
    expect(Buffer.from(decoded.arcv as Uint8Array).toString()).toBe(intent.recipient);
  });

  it("crafts an ASA transfer for an asset typed as a token", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 500n,
      asset: { type: "token", assetReference: "12345", assetOwner: "SENDER_ADDR" },
    };

    const result = await craftApiTransaction(mockAlgorandContext, intent);

    const decoded = decodeTxPayload(result.transaction);
    expect(decoded.type).toBe("axfer");
    expect(decoded.xaid).toBe(12345);
  });

  it("crafts an opt-in as a zero asset transfer to the sender, whatever the intent's recipient and amount", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "optIn",
      sender: "SENDER_ADDR",
      recipient: "",
      amount: 500n,
      asset: { type: "token", assetReference: "12345", assetOwner: "SENDER_ADDR" },
      memo: { type: "string", kind: "note", value: "hello" },
    };

    const result = await craftApiTransaction(mockAlgorandContext, intent);

    const decoded = decodeTxPayload(result.transaction);
    expect(decoded.type).toBe("axfer");
    expect(decoded.xaid).toBe(12345);
    expect(decoded.amt).toBe(0n);
    expect(Buffer.from(decoded.snd as Uint8Array).toString()).toBe("SENDER_ADDR");
    expect(Buffer.from(decoded.arcv as Uint8Array).toString()).toBe("SENDER_ADDR");
    expect(Buffer.from(decoded.note as Uint8Array).toString()).toBe("hello");
  });

  it("refuses to craft an opt-in without an asset", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "optIn",
      sender: "SENDER_ADDR",
      recipient: "SENDER_ADDR",
      amount: 0n,
      asset: { type: "native" },
    };

    await expect(craftApiTransaction(mockAlgorandContext, intent)).rejects.toMatchObject({
      name: "AlgorandAssetIdNotSet",
    });
  });

  it("should include memo from intent in the payload", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
      asset: { type: "native" },
      memo: { type: "string", kind: "note", value: "hello" },
    };

    const result = await craftApiTransaction(mockAlgorandContext, intent);

    const decoded = decodeTxPayload(result.transaction);
    expect(Buffer.from(decoded.note as Uint8Array).toString()).toBe("hello");
  });

  it("should expose txPayload in details", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
      asset: { type: "native" },
    };

    const result = await craftApiTransaction(mockAlgorandContext, intent);

    expect(result.details).toHaveProperty("txPayload");
    expect((result.details as { txPayload: { type: string } }).txPayload.type).toBe("pay");
  });

  it("should reject an opt-in whose token has no asset reference rather than craft a payment", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "optIn",
      sender: "SENDER_ADDR",
      recipient: "SENDER_ADDR",
      amount: 0n,
      asset: {
        type: "token",
        assetReference: "",
        assetOwner: "SENDER_ADDR",
      },
    };

    await expect(craftApiTransaction(mockAlgorandContext, intent)).rejects.toMatchObject({
      name: "AlgorandAssetIdNotSet",
    });
  });

  it("should reject a token send without an asset id rather than craft a payment", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 500n,
      asset: { type: "asa", assetReference: "" },
    };

    await expect(craftApiTransaction(mockAlgorandContext, intent)).rejects.toMatchObject({
      name: "AlgorandAssetIdNotSet",
    });
  });

  it("should sign with the custom fee", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
      asset: { type: "native" },
    };

    await craftApiTransaction(mockAlgorandContext, intent, { value: 5000n });

    expect(makePaymentTxnWithSuggestedParamsFromObject).toHaveBeenCalledTimes(1);
    expect(makePaymentTxnWithSuggestedParamsFromObject).toHaveBeenCalledWith(
      expect.objectContaining({
        suggestedParams: expect.objectContaining({ fee: 0, minFee: 5000 }),
      }),
    );
  });

  it("should estimate the fee without a custom fee", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...defaultParams, minFee: 2000 });
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
      asset: { type: "native" },
    };

    await craftApiTransaction(mockAlgorandContext, intent);

    expect(makePaymentTxnWithSuggestedParamsFromObject).toHaveBeenCalledTimes(1);
    expect(makePaymentTxnWithSuggestedParamsFromObject).toHaveBeenCalledWith(
      expect.objectContaining({
        suggestedParams: expect.objectContaining({ minFee: 2000 }),
      }),
    );
  });

  it("leaves the fee per byte to algosdk without a custom fee", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...defaultParams, fee: 10, minFee: 1000 });
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
      asset: { type: "native" },
    };

    await craftApiTransaction(mockAlgorandContext, intent);

    expect(makePaymentTxnWithSuggestedParamsFromObject).toHaveBeenCalledTimes(1);
    expect(makePaymentTxnWithSuggestedParamsFromObject).toHaveBeenCalledWith(
      expect.objectContaining({
        suggestedParams: expect.objectContaining({ fee: 10, minFee: 1000 }),
      }),
    );
  });

  it("should throw on an unsupported intent type", async () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "stake",
      sender: "SENDER_ADDR",
      recipient: "RECIPIENT_ADDR",
      amount: 1000000n,
      asset: { type: "native" },
    };

    await expect(craftApiTransaction(mockAlgorandContext, intent)).rejects.toThrow(
      "Unsupported Algorand intent type: stake",
    );
  });

  it("should throw for non-transaction intents", async () => {
    const intent = {
      intentType: "other",
      type: "stake",
      sender: "SENDER",
      amount: 1000000n,
    } as unknown as TransactionIntent<AlgorandMemo>;

    await expect(craftApiTransaction(mockAlgorandContext, intent)).rejects.toThrow(
      "Only transaction intents are supported",
    );
  });
});
