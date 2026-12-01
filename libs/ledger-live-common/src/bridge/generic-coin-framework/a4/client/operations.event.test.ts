import { A4NonNativeFeeError, A4HttpError } from "./errors";
import { logA4 } from "../log";
import {
  adaptA4OperationToLiveOperation,
  fetchA4Operations,
  type A4EventContext,
} from "./operations";
import type { A4OperationPart, A4OperationView } from "./types";
import { A4Client } from "./index";

jest.mock("../log", () => ({ logA4: jest.fn() }));
jest.mock("./registration", () => ({
  ensureA4Registered: jest.fn().mockResolvedValue(undefined),
  clearA4RegistrationCache: jest.fn(),
}));

const ADDRESS = "0xBE999727A7DEA74ceeAd95cd52801f974b844C54";
const PEER = "0xffcc5e352D7dFa5f2De4E6F2D099b202F00b7c1f";

function eventPart(operations: unknown[], address = ADDRESS.toLowerCase()): A4OperationPart {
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
    senders: [ADDRESS],
    recipients: [PEER],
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

const partsAgreeingWithNothing: A4OperationPart[] = [
  { type: "transfer", address: ADDRESS.toLowerCase(), asset: "native", amount: "-5" },
  { type: "fee", address: ADDRESS.toLowerCase(), asset: "native", amount: "-21" },
];

function newContext(overrides: Partial<A4EventContext> = {}): A4EventContext {
  return {
    chain: "ethereum_sepolia",
    counts: { event: 0, eventEmpty: 0, parts: 0, pending: 0, ignored: 0 },
    ...overrides,
  };
}

describe("operation ids whatever the source of a transaction", () => {
  const TOKEN_A = "0xTokenA";
  const TOKEN_B = "0xTokenB";
  const tokenOut = (reference: string, value: string) =>
    nativeOut({
      value,
      asset: { type: "erc20", assetReference: reference, assetOwner: ADDRESS },
    });
  const transfer = (asset: string, amount: string): A4OperationPart => ({
    type: "transfer",
    address: ADDRESS.toLowerCase(),
    asset,
    amount,
  });
  const ids = (parts: A4OperationPart[], assets: Record<string, string>) =>
    adaptA4OperationToLiveOperation(
      "account",
      ADDRESS,
      a4Operation(parts, { assets }),
      newContext(),
    ).map(operation => operation.id);

  it("gives a native OUT and two tokens the same ids from the event, the parts and the assets", () => {
    const assets = {
      native: "-1000",
      [`erc20.${TOKEN_A.toLowerCase()}`]: "-10",
      [`erc20.${TOKEN_B.toLowerCase()}`]: "-20",
    };
    const fromEvent = ids(
      [eventPart([nativeOut(), tokenOut(TOKEN_A, "10"), tokenOut(TOKEN_B, "20")])],
      assets,
    );
    const fromParts = ids(
      [
        transfer("native", "-1000"),
        transfer(`erc20.${TOKEN_A.toLowerCase()}`, "-10"),
        transfer(`erc20.${TOKEN_B.toLowerCase()}`, "-20"),
      ],
      assets,
    );
    const fromAssets = ids([], assets);

    expect(fromEvent).toEqual(["account-0xhash-OUT", "account-0xhash-OUT", "account-0xhash-OUT"]);
    expect(fromParts).toEqual(fromEvent);
    expect(fromAssets).toEqual(fromEvent);
  });

  it("numbers the second transfer of one token on its own, the same from the event and the parts", () => {
    const assets = { [`erc20.${TOKEN_A.toLowerCase()}`]: "-30" };
    const fromEvent = ids([eventPart([tokenOut(TOKEN_A, "10"), tokenOut(TOKEN_A, "20")])], assets);
    const fromParts = ids(
      [transfer(`erc20.${TOKEN_A.toLowerCase()}`, "-10"), transfer(`erc20.${TOKEN_A}`, "-20")],
      assets,
    );

    expect(fromEvent).toEqual(["account-0xhash-OUT", "account-0xhash-OUT-i1"]);
    expect(fromParts).toEqual(fromEvent);
  });
});

describe("adaptA4OperationToLiveOperation with an event context", () => {
  beforeEach(() => {
    jest.mocked(logA4).mockClear();
  });

  it("builds the operations from the event only, whatever the parts say", () => {
    const context = newContext();
    const a4Op = a4Operation([...partsAgreeingWithNothing, eventPart([nativeOut()])]);

    const operations = adaptA4OperationToLiveOperation("acc", ADDRESS, a4Op, context);

    expect(operations.map(op => [op.type, op.value.toString()])).toEqual([["OUT", "1021"]]);
    expect(context.counts).toEqual({ event: 1, eventEmpty: 0, parts: 0, pending: 0, ignored: 0 });
  });

  it("keeps the conversion from the parts for a transaction without the event", () => {
    const context = newContext();

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      ADDRESS,
      a4Operation(partsAgreeingWithNothing),
      context,
    );

    expect(operations.map(op => [op.type, op.value.toString()])).toEqual([["OUT", "26"]]);
    expect(context.counts).toEqual({ event: 0, eventEmpty: 0, parts: 1, pending: 0, ignored: 0 });
  });

  it("keeps the conversion from the assets for a pending transaction", () => {
    const context = newContext();

    const operations = adaptA4OperationToLiveOperation(
      "acc",
      ADDRESS,
      a4Operation(undefined),
      context,
    );

    expect(operations.map(op => op.type)).toEqual(["OUT"]);
    expect(context.counts).toEqual({ event: 0, eventEmpty: 0, parts: 0, pending: 1, ignored: 0 });
  });

  it("ignores the event of another address", () => {
    const context = newContext();
    const a4Op = a4Operation([
      ...partsAgreeingWithNothing,
      eventPart([nativeOut({ value: "999" })], PEER.toLowerCase()),
    ]);

    const operations = adaptA4OperationToLiveOperation("acc", ADDRESS, a4Op, context);

    expect(operations.map(op => op.value.toString())).toEqual(["26"]);
    expect(context.counts).toEqual({ event: 0, eventEmpty: 0, parts: 1, pending: 0, ignored: 0 });
  });

  it("falls back to the parts of this transaction only when the event is invalid", () => {
    const context = newContext();
    const a4Op = a4Operation([
      ...partsAgreeingWithNothing,
      eventPart([nativeOut({ value: "1.5" })]),
    ]);

    const operations = adaptA4OperationToLiveOperation("acc", ADDRESS, a4Op, context);

    expect(operations.map(op => op.value.toString())).toEqual(["26"]);
    expect(context.counts).toEqual({ event: 0, eventEmpty: 0, parts: 0, pending: 0, ignored: 1 });
    expect(logA4).toHaveBeenCalledWith(
      expect.objectContaining({ decision: "operations_event_invalid", chain: "ethereum_sepolia" }),
    );
  });

  it("gives no operation for an empty event, even when the account paid fees", () => {
    const context = newContext();
    const a4Op = a4Operation([...partsAgreeingWithNothing, eventPart([])], {
      feePayer: ADDRESS.toLowerCase(),
    });

    expect(adaptA4OperationToLiveOperation("acc", ADDRESS, a4Op, context)).toEqual([]);
    expect(context.counts).toEqual({ event: 0, eventEmpty: 1, parts: 0, pending: 0, ignored: 0 });
  });

  it("reads the parts when no context is given", () => {
    const a4Op = a4Operation([...partsAgreeingWithNothing, eventPart([nativeOut()])]);

    const operations = adaptA4OperationToLiveOperation("acc", ADDRESS, a4Op);

    expect(operations.map(op => op.value.toString())).toEqual(["26"]);
  });

  it("converts an event whose items pay their fee in a token without the native fee error", () => {
    const tokenFee = { type: "erc20", assetReference: "0xtoken", assetOwner: ADDRESS };
    const a4Op = a4Operation([eventPart([nativeOut({ fees: "50", feesAsset: tokenFee })])], {
      feeAsset: "erc20.0xtoken",
    });

    const operations = adaptA4OperationToLiveOperation("acc", ADDRESS, a4Op, newContext());

    expect(operations.map(op => op.value.toString())).toEqual(["1000"]);
  });

  it("throws the native fee error when the event is ignored and the fee is paid in a token", () => {
    const a4Op = a4Operation([...partsAgreeingWithNothing, eventPart([nativeOut()])], {
      feeAsset: "erc20.0xtoken",
    });

    expect(() => adaptA4OperationToLiveOperation("acc", ADDRESS, a4Op, newContext())).toThrow(
      A4NonNativeFeeError,
    );
  });

  it("throws the native fee error for a token fee without event, as before", () => {
    const a4Op = a4Operation(partsAgreeingWithNothing, { feeAsset: "erc20.0xtoken" });

    expect(() => adaptA4OperationToLiveOperation("acc", ADDRESS, a4Op, newContext())).toThrow(
      A4NonNativeFeeError,
    );
  });
});

const options = (loadEventContext: jest.Mock) => ({
  liveAccountId: "acc",
  address: ADDRESS,
  chain: "ethereum_sepolia",
  minHeight: 0,
  maxDcRoamRetries: 1,
  loadEventContext,
});

describe("fetchA4Operations with events", () => {
  let client: A4Client;
  let listOperationsSpy: jest.SpyInstance;

  beforeEach(() => {
    client = new A4Client("https://a4.test", "ethereum_sepolia");
    listOperationsSpy = jest.spyOn(client, "listOperations");
    jest.mocked(logA4).mockClear();
  });

  afterEach(() => {
    listOperationsSpy.mockRestore();
  });

  it("builds operations from the event and loads the family hooks once for several pages", async () => {
    const loadEventContext = jest.fn().mockResolvedValue({});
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

  it("does not load the family hooks when no transaction has an event", async () => {
    const loadEventContext = jest.fn().mockResolvedValue({});
    listOperationsSpy.mockResolvedValueOnce({
      data: { items: [a4Operation(partsAgreeingWithNothing)], nextToken: undefined },
      version: undefined,
    });

    await fetchA4Operations(client, "a4", options(loadEventContext));

    expect(loadEventContext).not.toHaveBeenCalled();
  });

  it("counts the transactions of a page without any event", async () => {
    const loadEventContext = jest.fn().mockResolvedValue({});
    listOperationsSpy.mockResolvedValueOnce({
      data: {
        items: [a4Operation(partsAgreeingWithNothing), a4Operation(undefined)],
        nextToken: undefined,
      },
      version: undefined,
    });

    await fetchA4Operations(client, "a4", options(loadEventContext));

    expect(jest.mocked(logA4)).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "A4 operations read: event=0 event_empty=0 parts=1 pending=1 ignored=0",
      }),
    );
  });

  it("logs one count line per read and counts only the attempt that succeeded after a DC roam", async () => {
    const loadEventContext = jest.fn().mockResolvedValue({});
    listOperationsSpy
      .mockResolvedValueOnce({
        data: { items: [a4Operation([eventPart([nativeOut()])])], nextToken: "page2" },
        version: undefined,
      })
      .mockRejectedValueOnce(new A4HttpError("precondition failed", 412))
      .mockResolvedValueOnce({
        data: { items: [a4Operation([eventPart([nativeOut()])])], nextToken: undefined },
        version: undefined,
      });

    await fetchA4Operations(client, "a4", options(loadEventContext));

    const countLogs = jest
      .mocked(logA4)
      .mock.calls.filter(([fields]) => fields.decision === "operations_source_counts");
    expect(countLogs.map(([fields]) => fields.message)).toEqual([
      "A4 operations read: event=1 event_empty=0 parts=0 pending=0 ignored=0",
    ]);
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
