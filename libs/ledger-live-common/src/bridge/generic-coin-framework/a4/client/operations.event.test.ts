import { A4NonNativeFeeError } from "./errors";
import { logA4 } from "../log";
import { adaptA4OperationToLiveOperation, fetchA4Operations } from "./operations";
import type { A4OperationPart, A4OperationView } from "./types";
import { A4Client } from "./index";

jest.mock("../log", () => ({ logA4: jest.fn() }));
jest.mock("./registration", () => ({
  ensureA4Registered: jest.fn().mockResolvedValue(undefined),
  clearA4RegistrationCache: jest.fn(),
}));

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
    const context = { chain: "ethereum_sepolia" };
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
    const context = { chain: "ethereum_sepolia" };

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
    const context = { chain: "ethereum_sepolia" };

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      a4Operation(undefined),
      context,
    );

    expect(operations.map(op => op.type)).toEqual(["OUT"]);
  });

  it("ignores the event of another address", () => {
    const context = { chain: "ethereum_sepolia" };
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
    const context = { chain: "ethereum_sepolia" };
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
    const context = { chain: "ethereum_sepolia" };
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
      { chain: "ethereum_sepolia" },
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
      adaptA4OperationToLiveOperation("acc", "0xBE999727A7DEA74ceeAd95cd52801f974b844C54", a4Op, {
        chain: "ethereum_sepolia",
      }),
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
      adaptA4OperationToLiveOperation("acc", "0xBE999727A7DEA74ceeAd95cd52801f974b844C54", a4Op, {
        chain: "ethereum_sepolia",
      }),
    ).toThrow(A4NonNativeFeeError);
  });
});

describe("fetchA4Operations with events", () => {
  const options = (loadEventContext: jest.Mock) => ({
    liveAccountId: "acc",
    address: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
    chain: "ethereum_sepolia",
    minHeight: 0,
    maxDcRoamRetries: 1,
    loadEventContext,
  });
  const nativeTransfer: A4OperationPart = {
    type: "transfer",
    address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
    asset: "native",
    amount: "-5",
  };
  let client: A4Client;
  let listOperationsSpy: jest.SpyInstance;

  beforeEach(() => {
    client = new A4Client("https://a4.test", "ethereum_sepolia");
    listOperationsSpy = jest.spyOn(client, "listOperations");
  });

  afterEach(() => {
    listOperationsSpy.mockRestore();
  });

  it("builds operations from the event and loads the family hooks once for the whole read", async () => {
    const loadEventContext = jest.fn().mockResolvedValue({ chain: "ethereum_sepolia" });
    listOperationsSpy
      .mockResolvedValueOnce({
        data: {
          items: [a4Operation([eventPart([nativeOut()])], { tx: { hash: "0x1" } })],
          nextToken: "page2",
        },
        version: undefined,
      })
      .mockResolvedValueOnce({
        data: {
          items: [a4Operation([eventPart([nativeOut()])], { tx: { hash: "0x2" } })],
          nextToken: undefined,
        },
        version: undefined,
      });

    const { operations } = await fetchA4Operations(client, "a4", options(loadEventContext));

    expect(operations.map(op => op.value.toString())).toEqual(["1021", "1021"]);
    expect(loadEventContext).toHaveBeenCalledTimes(1);
  });

  it("gives the family hooks of the context to the conversion of the event", async () => {
    const reviveFamilyExtra = jest.fn(extraRaw => ({ ...extraRaw, revived: true }));
    const feesPayerRule = { accountAddress: "0xbe999727a7dea74ceead95cd52801f974b844c54" };
    const loadEventContext = jest
      .fn()
      .mockResolvedValue({ chain: "ethereum_sepolia", reviveFamilyExtra, feesPayerRule });
    listOperationsSpy.mockResolvedValueOnce({
      data: {
        items: [
          a4Operation([eventPart([nativeOut({ details: { familyExtra: { shard: "3" } } })])], {
            feePayer: "0xffcc5e352d7dfa5f2de4e6f2d099b202f00b7c1f",
          }),
        ],
        nextToken: undefined,
      },
      version: undefined,
    });

    const { operations } = await fetchA4Operations(client, "a4", options(loadEventContext));

    expect(reviveFamilyExtra).toHaveBeenCalledTimes(1);
    expect(operations[0].extra).toEqual(expect.objectContaining({ shard: "3", revived: true }));
    expect(operations[0].value.toString()).toBe("1000");
  });

  it("tells the chain of an invalid event in its warning", async () => {
    listOperationsSpy.mockResolvedValueOnce({
      data: {
        items: [a4Operation([eventPart([nativeOut({ value: "1.5" })])])],
        nextToken: undefined,
      },
      version: undefined,
    });

    await fetchA4Operations(
      client,
      "a4",
      options(jest.fn().mockResolvedValue({ chain: "ethereum_sepolia" })),
    );

    expect(logA4).toHaveBeenCalledWith(
      expect.objectContaining({ decision: "operations_event_invalid", chain: "ethereum_sepolia" }),
    );
  });

  it("propagates a failing hooks loader so the caller falls back to the delegate", async () => {
    const loadEventContext = jest.fn().mockRejectedValue(new Error("hooks unavailable"));
    listOperationsSpy.mockResolvedValueOnce({
      data: { items: [a4Operation([eventPart([nativeOut()])])], nextToken: undefined },
      version: undefined,
    });

    await expect(fetchA4Operations(client, "a4", options(loadEventContext))).rejects.toThrow(
      "hooks unavailable",
    );
  });
});
