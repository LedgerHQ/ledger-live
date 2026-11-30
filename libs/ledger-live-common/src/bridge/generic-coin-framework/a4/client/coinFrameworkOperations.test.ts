import { logA4 } from "../log";
import { findCoinFrameworkOperations } from "./coinFrameworkOperations";
import type { A4OperationPart, A4OperationView } from "./types";

jest.mock("../log", () => ({ logA4: jest.fn() }));

function a4Operation(parts: A4OperationPart[] | undefined): A4OperationView {
  return {
    tx: { hash: "0xhash" },
    assets: {},
    events: {},
    failed: false,
    fees: "21000",
    feeAsset: "native",
    parts,
  };
}

function operationsEvent(operations: unknown[], address: string): A4OperationPart {
  return {
    type: "event",
    address,
    eventPath: "coin-framework.operations.v0",
    eventData: { operations },
  };
}

function nativeIn(overrides: Record<string, unknown> = {}) {
  return {
    type: "IN",
    asset: { type: "native" },
    value: "8200199576048945",
    details: { gasLimit: "21000", gasPrice: "43843609", sequence: 3 },
    senders: ["0xffcc5e352D7dFa5f2De4E6F2D099b202F00b7c1f"],
    recipients: ["0xBE999727A7DEA74ceeAd95cd52801f974b844C54"],
    ...overrides,
  };
}

describe("findCoinFrameworkOperations", () => {
  beforeEach(() => {
    jest.mocked(logA4).mockClear();
  });

  it("returns the operations of the event", () => {
    const a4Op = a4Operation([
      operationsEvent([nativeIn()], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [nativeIn()],
    );
  });

  it("picks the coin-framework event when another event comes first", () => {
    const erc20Out = {
      type: "OUT",
      asset: {
        type: "erc20",
        assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
        assetReference: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
      },
      value: "2500000",
      details: { gasLimit: "54656", assetAmount: "2500000", ledgerOpType: "OUT" },
      senders: ["0xBE999727A7DEA74ceeAd95cd52801f974b844C54"],
      recipients: ["0xffcc5e352D7dFa5f2De4E6F2D099b202F00b7c1f"],
    };
    const a4Op = a4Operation([
      {
        type: "event",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        eventPath: "SmartContractInteraction",
        eventData: {
          contractAddress: "0x1c7d4b196cb0c7b01d743fbc6116a902379c7238",
          contractPayload: "0xa9059cbb",
        },
      },
      operationsEvent([erc20Out], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [erc20Out],
    );
  });

  it("matches the address without case sensitivity", () => {
    const a4Op = a4Operation([
      operationsEvent([nativeIn()], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [nativeIn()],
    );
  });

  it("returns undefined when the event belongs to another address", () => {
    const a4Op = a4Operation([
      operationsEvent([nativeIn()], "0xffcc5e352d7dfa5f2de4e6f2d099b202f00b7c1f"),
    ]);

    expect(
      findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54"),
    ).toBeUndefined();
  });

  it("returns undefined for a pending operation without parts", () => {
    expect(
      findCoinFrameworkOperations(
        a4Operation(undefined),
        "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      ),
    ).toBeUndefined();
  });

  it("returns undefined without logging when there is no coin-framework event", () => {
    const a4Op = a4Operation([
      {
        type: "transfer",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        asset: "native",
        amount: "1",
      },
      {
        type: "event",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        eventPath: "SmartContractInteraction",
        eventData: { contractAddress: "0x1c7d4b196cb0c7b01d743fbc6116a902379c7238" },
      },
    ]);

    expect(
      findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54"),
    ).toBeUndefined();
    expect(logA4).not.toHaveBeenCalled();
  });

  it("returns an empty array for an event without operations", () => {
    const a4Op = a4Operation([operationsEvent([], "0xbe999727a7dea74ceead95cd52801f974b844c54")]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [],
    );
  });

  it("returns both operations of a self-send", () => {
    const selfIn = nativeIn({
      senders: ["0xBE999727A7DEA74ceeAd95cd52801f974b844C54"],
      recipients: ["0xBE999727A7DEA74ceeAd95cd52801f974b844C54"],
    });
    const selfOut = { ...selfIn, type: "OUT" };
    const a4Op = a4Operation([
      operationsEvent([selfIn, selfOut], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [selfIn, selfOut],
    );
  });

  it("returns the fees operation of a failed transaction without a failed flag", () => {
    const fees = {
      type: "FEES",
      asset: { type: "native" },
      value: "0",
      details: { gasLimit: "25000", gasPrice: "32764635", sequence: 8 },
      senders: ["0xBE999727A7DEA74ceeAd95cd52801f974b844C54"],
      recipients: ["0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238"],
    };
    const a4Op = a4Operation([
      operationsEvent([fees], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [fees],
    );
  });

  it("accepts a negative value", () => {
    const negative = nativeIn({ type: "CONTRACT_CALL", value: "-42" });
    const a4Op = a4Operation([
      operationsEvent([negative], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [negative],
    );
  });

  it("tolerates unknown fields in the event and in its operations", () => {
    const withUnknownField = nativeIn({ futureField: { nested: true } });
    const a4Op = a4Operation([
      {
        type: "event",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        eventPath: "coin-framework.operations.v0",
        eventData: { operations: [withUnknownField], futureEventField: 1 },
      },
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [withUnknownField],
    );
    expect(logA4).not.toHaveBeenCalled();
  });

  it("uses the first event when two events share the path and the address", () => {
    const a4Op = a4Operation([
      operationsEvent([nativeIn({ value: "1" })], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
      operationsEvent([nativeIn({ value: "2" })], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [nativeIn({ value: "1" })],
    );
  });

  it("accepts a negative fee", () => {
    const withRebate = nativeIn({ fees: "-1000" });
    const a4Op = a4Operation([
      operationsEvent([withRebate], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [withRebate],
    );
  });

  it("keeps the per-operation overrides", () => {
    const overridden = nativeIn({
      fees: "7",
      feesAsset: {
        type: "erc20",
        assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
        assetReference: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
      },
      failed: true,
      feesPayer: "0xffcc5e352D7dFa5f2De4E6F2D099b202F00b7c1f",
    });
    const a4Op = a4Operation([
      operationsEvent([overridden], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [overridden],
    );
  });

  it.each([
    ["a decimal value", nativeIn({ value: "1.5" })],
    ["an empty value", nativeIn({ value: "" })],
    ["an exponent value", nativeIn({ value: "1e18" })],
    ["a number value", nativeIn({ value: 42 })],
    ["a decimal fee", nativeIn({ fees: "0.1" })],
    ["an empty fee", nativeIn({ fees: "" })],
    ["a null details", nativeIn({ details: null })],
    ["a details that is a list", nativeIn({ details: ["gasLimit"] })],
    ["a details that is a string", nativeIn({ details: "gasLimit" })],
    ["a null fees asset", nativeIn({ feesAsset: null })],
    ["a fees asset without type", nativeIn({ feesAsset: { assetReference: "0x1c7D" } })],
    ["a null fees payer", nativeIn({ feesPayer: null })],
    ["a missing asset", nativeIn({ asset: undefined })],
    ["senders that are not a list", nativeIn({ senders: "0xffcc" })],
    ["a failed flag that is not a boolean", nativeIn({ failed: "true" })],
  ])("returns undefined and logs for %s", (_name, invalid) => {
    const a4Op = a4Operation([
      operationsEvent([nativeIn(), invalid], "0xbe999727a7dea74ceead95cd52801f974b844c54"),
    ]);

    expect(
      findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54"),
    ).toBeUndefined();
    expect(logA4).toHaveBeenCalledTimes(1);
    expect(logA4).toHaveBeenCalledWith(
      expect.objectContaining({ level: "warn", decision: "operations_event_invalid" }),
    );
  });

  it.each([
    ["event data that is not an object", "oops"],
    ["event data without operations", {}],
    ["operations that are not a list", { operations: "none" }],
  ])("returns undefined and logs for %s", (_name, eventData) => {
    const a4Op = a4Operation([
      {
        type: "event",
        address: "0xbe999727a7dea74ceead95cd52801f974b844c54",
        eventPath: "coin-framework.operations.v0",
        eventData,
      },
    ]);

    expect(
      findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54"),
    ).toBeUndefined();
    expect(logA4).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["fees that are a decimal", { fees: "1.5" }, "operations_event_invalid_fees"],
    ["fees that are empty", { fees: "" }, "operations_event_invalid_fees"],
    ["fees that are a word", { fees: "free" }, "operations_event_invalid_fees"],
    [
      "a fee paid in a token that an item inherits",
      { feeAsset: "erc20.0x1c7d4b196cb0c7b01d743fbc6116a902379c7238" },
      "operations_event_inherited_non_native_fee",
    ],
  ])("returns undefined and logs for %s on the A4 operation", (_name, overrides, decision) => {
    const a4Op = {
      ...a4Operation([operationsEvent([nativeIn()], "0xbe999727a7dea74ceead95cd52801f974b844c54")]),
      ...overrides,
    };

    expect(
      findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54"),
    ).toBeUndefined();
    expect(logA4).toHaveBeenCalledWith(expect.objectContaining({ level: "warn", decision }));
  });

  it.each([
    ["negative fees", { fees: "-1000" }, nativeIn()],
    ["fees that every item replaces", { fees: "" }, nativeIn({ fees: "7" })],
    [
      "a token fee and an item with its own fees asset",
      { feeAsset: "erc20.0x1c7d4b196cb0c7b01d743fbc6116a902379c7238" },
      nativeIn({ feesAsset: { type: "erc20", assetReference: "0x1c7D", assetOwner: "0xBE99" } }),
    ],
    [
      "a token fee and an item with its own fees",
      { feeAsset: "erc20.0x1c7d4b196cb0c7b01d743fbc6116a902379c7238" },
      nativeIn({ fees: "50" }),
    ],
  ])("keeps the event with %s on the A4 operation", (_name, overrides, item) => {
    const a4Op = {
      ...a4Operation([operationsEvent([item], "0xbe999727a7dea74ceead95cd52801f974b844c54")]),
      ...overrides,
    };

    expect(findCoinFrameworkOperations(a4Op, "0xBE999727A7DEA74ceeAd95cd52801f974b844C54")).toEqual(
      [item],
    );
    expect(logA4).not.toHaveBeenCalled();
  });
});
