import { A4NonNativeFeeError } from "./errors";
import { logA4 } from "../log";
import { adaptA4OperationToLiveOperation } from "./operations";
import type { A4OperationPart, A4OperationView } from "./types";

jest.mock("../log", () => ({ logA4: jest.fn() }));

function eventPart(
  operations: unknown[],
  address = "0xbe999727a7dea74ceead95cd52801f974b844c54",
): A4OperationPart {
  return {
    type: "event",
    address,
    eventPath: "coin-framework.operations.v0",
    eventData: { operations },
  };
}

function nativeOut(overrides: Record<string, unknown> = {}) {
  return {
    type: "OUT",
    asset: { type: "native" },
    value: "1000",
    senders: ["0xBE999727A7DEA74ceeAd95cd52801f974b844C54"],
    recipients: ["0xffcc5e352D7dFa5f2De4E6F2D099b202F00b7c1f"],
    ...overrides,
  };
}

function a4Operation(
  parts: A4OperationPart[] | null | undefined,
  overrides: Partial<A4OperationView> = {},
): A4OperationView {
  return {
    block: { hash: "0xblock", height: 100, time: "2024-01-01T00:00:00Z" },
    tx: { hash: "0xhash" },
    assets: { native: "-5" },
    events: {},
    failed: false,
    fees: "21",
    feeAsset: "native",
    parts: parts ?? undefined,
    ...overrides,
  };
}

describe("adaptA4OperationToLiveOperation with an event context", () => {
  beforeEach(() => {
    jest.mocked(logA4).mockClear();
  });

  it("builds the operations from the event only, whatever the parts say", () => {
    const context = {};
    const a4Op = a4Operation([
      {
        type: "transfer",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        asset: "native",
        amount: "-5",
      },
      {
        type: "fee",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        asset: "native",
        amount: "-21",
      },
      eventPart([nativeOut()]),
    ]);

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      a4Op,
      context,
    );

    expect(operations.map(op => [op.type, op.value.toString()])).toEqual([["OUT", "1021"]]);
  });

  it("keeps the conversion from the parts for a transaction without the event", () => {
    const context = {};

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      a4Operation([
        {
          type: "transfer",
          address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
          asset: "native",
          amount: "-5",
        },
        {
          type: "fee",
          address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
          asset: "native",
          amount: "-21",
        },
      ]),
      context,
    );

    expect(operations.map(op => [op.type, op.value.toString()])).toEqual([["OUT", "26"]]);
  });

  it("keeps the conversion from the assets for a pending transaction", () => {
    const context = {};

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      a4Operation(undefined),
      context,
    );

    expect(operations.map(op => op.type)).toEqual(["OUT"]);
  });

  it("ignores the event of another address", () => {
    const context = {};
    const a4Op = a4Operation([
      {
        type: "transfer",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        asset: "native",
        amount: "-5",
      },
      {
        type: "fee",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        asset: "native",
        amount: "-21",
      },
      eventPart([nativeOut({ value: "999" })], "0xffcc5e352d7dfa5f2de4e6f2d099b202f00b7c1f"),
    ]);

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      a4Op,
      context,
    );

    expect(operations.map(op => op.value.toString())).toEqual(["26"]);
  });

  it("falls back to the parts of this transaction only when the event is invalid", () => {
    const context = {};
    const a4Op = a4Operation([
      {
        type: "transfer",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        asset: "native",
        amount: "-5",
      },
      {
        type: "fee",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        asset: "native",
        amount: "-21",
      },
      eventPart([nativeOut({ value: "1.5" })]),
    ]);

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      a4Op,
      context,
    );

    expect(operations.map(op => op.value.toString())).toEqual(["26"]);
    expect(logA4).toHaveBeenCalledWith(
      expect.objectContaining({ decision: "operations_event_invalid" }),
    );
  });

  it("gives no operation for an empty event, even when the account paid fees", () => {
    const context = {};
    const a4Op = a4Operation(
      [
        {
          type: "transfer",
          address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
          asset: "native",
          amount: "-5",
        },
        {
          type: "fee",
          address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
          asset: "native",
          amount: "-21",
        },
        eventPart([]),
      ],
      {
        feePayer: "0xbe999727a7dea74ceead95cd52801f974b844c54",
      },
    );

    expect(
      adaptA4OperationToLiveOperation(
        "acc",
        "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
        a4Op,
        context,
      ),
    ).toEqual([]);
  });

  it("reads the parts when no context is given", () => {
    const a4Op = a4Operation([
      {
        type: "transfer",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        asset: "native",
        amount: "-5",
      },
      {
        type: "fee",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        asset: "native",
        amount: "-21",
      },
      eventPart([nativeOut()]),
    ]);

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      a4Op,
    );

    expect(operations.map(op => op.value.toString())).toEqual(["26"]);
  });

  it("converts an event whose items pay their fee in a token without the native fee error", () => {
    const tokenFee = {
      type: "erc20",
      assetReference: "0xtoken",
      assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
    };
    const a4Op = a4Operation([eventPart([nativeOut({ fees: "50", feesAsset: tokenFee })])], {
      feeAsset: "erc20.0xtoken",
    });

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      a4Op,
      {},
    );

    expect(operations.map(op => op.value.toString())).toEqual(["1000"]);
  });

  it("throws the native fee error when the event is ignored and the fee is paid in a token", () => {
    const a4Op = a4Operation(
      [
        {
          type: "transfer",
          address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
          asset: "native",
          amount: "-5",
        },
        {
          type: "fee",
          address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
          asset: "native",
          amount: "-21",
        },
        eventPart([nativeOut()]),
      ],
      {
        feeAsset: "erc20.0xtoken",
      },
    );

    expect(() =>
      adaptA4OperationToLiveOperation(
        "acc",
        "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
        a4Op,
        {},
      ),
    ).toThrow(A4NonNativeFeeError);
  });

  it("throws the native fee error for a token fee without event, as before", () => {
    const a4Op = a4Operation(
      [
        {
          type: "transfer",
          address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
          asset: "native",
          amount: "-5",
        },
        {
          type: "fee",
          address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
          asset: "native",
          amount: "-21",
        },
      ],
      { feeAsset: "erc20.0xtoken" },
    );

    expect(() =>
      adaptA4OperationToLiveOperation(
        "acc",
        "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
        a4Op,
        {},
      ),
    ).toThrow(A4NonNativeFeeError);
  });
});
