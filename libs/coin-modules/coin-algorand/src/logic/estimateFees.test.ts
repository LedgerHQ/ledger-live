import type { TransactionIntent } from "@ledgerhq/coin-module-framework/api/types";
import { ALGORAND_DUMMY_ADDRESS } from "../constants";
import * as network from "../network";
import type { AlgorandMemo } from "../types";
import { estimateFees, estimateIntentFees } from "./estimateFees";
import { mockAlgorandContext } from "../test/context";
import { ALGORAND_MAX_MEMO_SIZE } from "./validateMemo";

jest.mock("../network");

const mockGetTransactionParams = network.getTransactionParams as jest.MockedFunction<
  typeof network.getTransactionParams
>;

describe("estimateFees", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return minimum fee when suggested fee is 0", async () => {
    mockGetTransactionParams.mockResolvedValue({
      fee: 0,
      minFee: 1000,
      firstRound: 1000,
      lastRound: 2000,
      genesisHash: "hash",
      genesisID: "mainnet-v1.0",
    });

    const result = await estimateFees(mockAlgorandContext);

    expect(result.value).toBe(1000n);
  });

  it("should calculate fee based on transaction size when fee > 0", async () => {
    mockGetTransactionParams.mockResolvedValue({
      fee: 1, // 1 microAlgo per byte
      minFee: 1000,
      firstRound: 1000,
      lastRound: 2000,
      genesisHash: "hash",
      genesisID: "mainnet-v1.0",
    });

    // Default size is 250 + 71 = 321 bytes
    const result = await estimateFees(mockAlgorandContext);

    expect(result.value).toBe(1000n); // max(321, 1000) = 1000
  });

  it("should use custom transaction size when provided", async () => {
    mockGetTransactionParams.mockResolvedValue({
      fee: 10, // 10 microAlgos per byte
      minFee: 1000,
      firstRound: 1000,
      lastRound: 2000,
      genesisHash: "hash",
      genesisID: "mainnet-v1.0",
    });

    // Custom size 500 + 71 = 571 bytes * 10 = 5710
    const result = await estimateFees(mockAlgorandContext, 500);

    expect(result.value).toBe(5710n);
  });

  it("should return minimum fee when calculated fee is lower", async () => {
    mockGetTransactionParams.mockResolvedValue({
      fee: 1,
      minFee: 5000,
      firstRound: 1000,
      lastRound: 2000,
      genesisHash: "hash",
      genesisID: "mainnet-v1.0",
    });

    const result = await estimateFees(mockAlgorandContext);

    expect(result.value).toBe(5000n);
  });

  it("should propagate network errors", async () => {
    mockGetTransactionParams.mockRejectedValue(new Error("Network error"));

    await expect(estimateFees(mockAlgorandContext)).rejects.toThrow("Network error");
  });
});

describe("estimateIntentFees", () => {
  const params = {
    minFee: 1000,
    firstRound: 1000,
    lastRound: 2000,
    genesisHash: "SGO1GKSzyE7IEPItTxCByw9x8FmnrCDexi9/cOUJOiI=",
    genesisID: "mainnet-v1.0",
  };
  const send: TransactionIntent<AlgorandMemo> = {
    intentType: "transaction",
    type: "send",
    sender: ALGORAND_DUMMY_ADDRESS,
    recipient: "2CDLK2MZHRQF5AET7FH6IXAXSTNAEEBAXL3GB43NGHWJSSQ3XVWN4SRWYE",
    amount: 1000000n,
    asset: { type: "native" },
  };
  const longNote: AlgorandMemo = {
    type: "string",
    kind: "note",
    value: "a".repeat(ALGORAND_MAX_MEMO_SIZE),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns the minimum fee, without crafting, when the network charges no fee per byte", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...params, fee: 0 });
    const optInWithoutAsset: TransactionIntent<AlgorandMemo> = { ...send, type: "optIn" };

    const result = await estimateIntentFees(mockAlgorandContext, optInWithoutAsset);

    expect(result).toEqual({ value: 1000n });
  });

  it("charges every byte of the note when the network charges per byte", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...params, fee: 10 });

    const plain = await estimateIntentFees(mockAlgorandContext, send);
    const withNote = await estimateIntentFees(mockAlgorandContext, { ...send, memo: longNote });

    expect(withNote.value - plain.value).toBeGreaterThanOrEqual(
      10n * BigInt(ALGORAND_MAX_MEMO_SIZE),
    );
  });

  it("estimates a recipient that is not an address yet like any address", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...params, fee: 10 });

    const typed = await estimateIntentFees(mockAlgorandContext, send);
    const empty = await estimateIntentFees(mockAlgorandContext, { ...send, recipient: "" });

    expect(empty).toEqual(typed);
  });
});
