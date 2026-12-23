import type { TransactionIntent } from "@ledgerhq/coin-module-framework/api/types";
import { ALGORAND_DUMMY_ADDRESS } from "../constants";
import * as network from "../network";
import type { AlgorandMemo } from "../types";
import { estimateFees } from "./estimateFees";
import { mockAlgorandContext } from "../test/context";
import { ALGORAND_MAX_MEMO_SIZE } from "./validateMemo";

jest.mock("../network");

const mockGetTransactionParams = network.getTransactionParams as jest.MockedFunction<
  typeof network.getTransactionParams
>;

describe("estimateFees", () => {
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

  it("returns the minimum fee when the network charges no fee per byte", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...params, fee: 0 });

    const result = await estimateFees(mockAlgorandContext, send);

    expect(result).toEqual({ value: 1000n });
  });

  it("estimates an opt-in before its asset is picked, at least as high as with any asset", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...params, fee: 10 });
    const optIn: TransactionIntent<AlgorandMemo> = {
      ...send,
      type: "optIn",
      recipient: ALGORAND_DUMMY_ADDRESS,
      amount: 0n,
      asset: { type: "token" },
    };

    const draft = await estimateFees(mockAlgorandContext, optIn);
    const picked = await estimateFees(mockAlgorandContext, {
      ...optIn,
      asset: { type: "token", assetReference: "31566704" },
    });

    expect(draft.value).toBeGreaterThanOrEqual(picked.value);
  });

  it("prices a native send-max for the amount it ends up sending", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...params, fee: 10 });

    const sendMax = await estimateFees(mockAlgorandContext, {
      ...send,
      amount: 0n,
      useAllAmount: true,
    });
    const signed = await estimateFees(mockAlgorandContext, { ...send, amount: 4_999_000_000n });

    expect(sendMax.value).toBeGreaterThanOrEqual(signed.value);
  });

  it("estimates a token send of the largest amount an asset can hold", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...params, fee: 10 });

    const result = await estimateFees(mockAlgorandContext, {
      ...send,
      amount: 18_446_744_073_709_551_615n,
      useAllAmount: true,
      asset: { type: "token", assetReference: "31566704" },
    });

    expect(result.value).toBeGreaterThanOrEqual(1000n);
  });

  it("charges every byte of the note when the network charges per byte", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...params, fee: 10 });

    const plain = await estimateFees(mockAlgorandContext, send);
    const withNote = await estimateFees(mockAlgorandContext, { ...send, memo: longNote });

    expect(withNote.value - plain.value).toBeGreaterThanOrEqual(
      10n * BigInt(ALGORAND_MAX_MEMO_SIZE),
    );
  });

  it("estimates a recipient that is not an address yet like any address", async () => {
    mockGetTransactionParams.mockResolvedValue({ ...params, fee: 10 });

    const typed = await estimateFees(mockAlgorandContext, send);
    const empty = await estimateFees(mockAlgorandContext, { ...send, recipient: "" });

    expect(empty).toEqual(typed);
  });

  it("propagates network errors", async () => {
    mockGetTransactionParams.mockRejectedValue(new Error("Network error"));

    await expect(estimateFees(mockAlgorandContext, send)).rejects.toThrow("Network error");
  });
});
