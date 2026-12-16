import BigNumber from "bignumber.js";
import {
  encodeOperationId,
  encodeSubOperationId,
  getOperationAmountNumber,
  OPERATION_TYPE_IN_FAMILY,
  OPERATION_TYPE_OUT_FAMILY,
  OPERATION_TYPE_STAKE_FAMILY,
} from "@ledgerhq/ledger-wallet-framework/operation";
import type { Operation } from "@ledgerhq/types-live";
import type { OperationCommon } from "../../types";
import { buildTokenFeeOperations } from "../../tokenFeeOperations";
import { fromCoinFrameworkOperations } from "./fromCoinFrameworkOperations";
import type { A4CoinFrameworkOperation, A4OperationView } from "./types";

function a4Operation(overrides: Partial<A4OperationView> = {}): A4OperationView {
  return {
    block: { hash: "0xblock", height: 12242637, time: "2026-11-30T09:21:48Z" },
    tx: { hash: "0xhash", details: { gasLimit: 21000, gasPrice: 43843609, sequence: 3 } },
    assets: {},
    events: {},
    failed: false,
    fees: "920715789000",
    feeAsset: "native",
    feePayer: "0xffcc5e352d7dfa5f2de4e6f2d099b202f00b7c1f",
    ...overrides,
  };
}

function eventOperation(
  overrides: Partial<A4CoinFrameworkOperation> = {},
): A4CoinFrameworkOperation {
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

function tokenOut(): A4CoinFrameworkOperation {
  return eventOperation({
    type: "OUT",
    value: "10",
    asset: {
      type: "erc20",
      assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      assetReference: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    },
  });
}

function nativeFees(): A4CoinFrameworkOperation {
  return eventOperation({ type: "FEES", value: "0" });
}

function balanceDelta(operations: Operation[]): string {
  return operations
    .reduce((sum, operation) => sum.plus(getOperationAmountNumber(operation)), new BigNumber(0))
    .toFixed();
}

function values(operations: { value: BigNumber }[]): string[] {
  return operations.map(operation => operation.value.toFixed());
}

describe("fromCoinFrameworkOperations", () => {
  it("converts an incoming native operation", () => {
    const [operation] = fromCoinFrameworkOperations("account", a4Operation(), [eventOperation()]);

    expect(operation).toEqual(
      expect.objectContaining({
        id: encodeOperationId("account", "0xhash", "IN"),
        hash: "0xhash",
        accountId: "account",
        type: "IN",
        blockHash: "0xblock",
        blockHeight: 12242637,
        date: new Date("2026-11-30T09:21:48Z"),
        senders: ["0xffcc5e352D7dFa5f2De4E6F2D099b202F00b7c1f"],
        recipients: ["0xBE999727A7DEA74ceeAd95cd52801f974b844C54"],
        hasFailed: false,
      }),
    );
    expect(operation.value.toFixed()).toBe("8200199576048945");
    expect(operation.fee.toFixed()).toBe("920715789000");
    expect(operation.transactionSequenceNumber?.toFixed()).toBe("3");
  });

  it.each([
    ["the fees", "2224880343000", "28115461059569066", "28117685939912066"],
    ["a negative fee", "-1000", "10", "-990"],
  ])("adds %s to the value of an outgoing native operation", (_name, fees, value, expected) => {
    const [operation] = fromCoinFrameworkOperations("account", a4Operation({ fees }), [
      eventOperation({ type: "OUT", value }),
    ]);

    expect(operation.value.toFixed()).toBe(expected);
    expect(operation.fee.toFixed()).toBe(fees);
  });

  it("keeps the token reference and amount of an outgoing ERC-20 operation", () => {
    const [operation] = fromCoinFrameworkOperations("account", a4Operation(), [
      eventOperation({
        type: "OUT",
        asset: {
          type: "erc20",
          assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
          assetReference: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
        },
        value: "2500000",
        details: { assetAmount: "2500000", ledgerOpType: "OUT" },
      }),
    ]);

    expect(operation.value.toFixed()).toBe("2500000");
    expect(operation.extra).toEqual(
      expect.objectContaining({
        assetReference: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
        assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
        assetAmount: "2500000",
        ledgerOpType: "OUT",
      }),
    );
  });

  it("numbers the operations that repeat a type, in the order of the event", () => {
    const operations = fromCoinFrameworkOperations("account", a4Operation(), [
      eventOperation({ type: "IN" }),
      eventOperation({ type: "OUT" }),
      eventOperation({ type: "OUT" }),
      eventOperation({ type: "OUT" }),
    ]);

    expect(operations.map(operation => operation.id)).toEqual([
      encodeOperationId("account", "0xhash", "IN"),
      encodeOperationId("account", "0xhash", "OUT"),
      encodeSubOperationId("account", "0xhash", "OUT", 1),
      encodeSubOperationId("account", "0xhash", "OUT", 2),
    ]);
  });

  it.each([
    ["a token operation before the native one", [tokenOut(), eventOperation({ type: "OUT" })]],
    ["a token operation after the native one", [eventOperation({ type: "OUT" }), tokenOut()]],
    [
      "an internal operation before the native one",
      [
        eventOperation({ type: "OUT", details: { internal: true } }),
        eventOperation({ type: "OUT" }),
      ],
    ],
    [
      "an internal operation after the native one",
      [
        eventOperation({ type: "OUT" }),
        eventOperation({ type: "OUT", details: { internal: true } }),
      ],
    ],
  ])(
    "keeps the canonical id on each native, token and internal operation with %s",
    (_name, items) => {
      const operations = fromCoinFrameworkOperations("account", a4Operation(), items);

      expect(operations.map(operation => operation.id)).toEqual([
        encodeOperationId("account", "0xhash", "OUT"),
        encodeOperationId("account", "0xhash", "OUT"),
      ]);
    },
  );

  it.each([
    [
      "an NFT operation",
      {},
      [
        eventOperation({ type: "OUT", details: { ledgerOpType: "NFT_OUT" } }),
        eventOperation({ type: "OUT" }),
        eventOperation({ type: "OUT" }),
      ],
      [
        encodeOperationId("account", "0xhash", "OUT"),
        encodeSubOperationId("account", "0xhash", "OUT", 1),
      ],
    ],
    [
      "an incoming operation of a failed transaction",
      { failed: true },
      [eventOperation({ type: "IN" }), eventOperation({ type: "OUT" })],
      [encodeOperationId("account", "0xhash", "OUT")],
    ],
  ])("drops %s and counts the ids after the drop", (_name, overrides, items, expectedIds) => {
    const operations = fromCoinFrameworkOperations("account", a4Operation(overrides), items);

    expect(operations.map(operation => operation.id)).toEqual(expectedIds);
  });

  it("uses the fees and the failure of the item over those of the A4 operation", () => {
    const [operation] = fromCoinFrameworkOperations(
      "account",
      a4Operation({
        fees: "100",
        failed: false,
        feePayer: "0xbe999727a7dea74ceead95cd52801f974b844c54",
      }),
      [eventOperation({ type: "OUT", value: "10", fees: "7", failed: true })],
      undefined,
      { accountAddress: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54" },
    );

    expect(operation.fee.toFixed()).toBe("7");
    expect(operation.hasFailed).toBe(true);
    expect(operation.value.toFixed()).toBe("7");
  });

  it.each([
    ["the A4 operation names the account", {}, "110"],
    [
      "the item names another payer",
      { feesPayer: "0xffcc5e352d7dfa5f2de4e6f2d099b202f00b7c1f" },
      "10",
    ],
  ])("charges the fees to the account only when %s", (_name, item, expected) => {
    const [operation] = fromCoinFrameworkOperations(
      "account",
      a4Operation({ fees: "100", feePayer: "0xbe999727a7dea74ceead95cd52801f974b844c54" }),
      [eventOperation({ type: "OUT", value: "10", ...item })],
      undefined,
      { accountAddress: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54" },
    );

    expect(operation.value.toFixed()).toBe(expected);
  });

  it("gives one fees operation of the token for several native operations that share a token fee", async () => {
    const feesAsset = {
      type: "erc20",
      assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      assetReference: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    };
    const operations = fromCoinFrameworkOperations(
      "account",
      a4Operation({ fees: "50", feePayer: "0xbe999727a7dea74ceead95cd52801f974b844c54" }),
      [
        eventOperation({ type: "OUT", value: "1", feesAsset }),
        eventOperation({ type: "OUT", value: "2", feesAsset }),
        eventOperation({ type: "OUT", value: "3", feesAsset }),
      ],
    );

    const feeOperations = await buildTokenFeeOperations(
      operations as OperationCommon[],
      "0xbe999727a7dea74ceead95cd52801f974b844c54",
      {
        getTokenFromAsset: jest.fn().mockResolvedValue({ id: "ethereum/erc20/token" }),
        getAssetFromToken: () => feesAsset,
      },
      [],
    );

    expect(feeOperations).toHaveLength(1);
    expect(feeOperations[0].operation.value.toFixed()).toBe("50");
    expect(values(operations)).toEqual(["1", "2", "3"]);
    expect(operations.map(operation => operation.fee.toFixed())).toEqual(["0", "0", "0"]);
    expect(operations.map(operation => operation.extra)).toEqual([
      expect.objectContaining({ feeAmount: "50", feeAsset: feesAsset }),
      expect.objectContaining({ feeAmount: "50", feeAsset: feesAsset }),
      expect.objectContaining({ feeAmount: "50", feeAsset: feesAsset }),
    ]);
  });

  it.each([
    [
      "inherited fees on three outgoing operations",
      {},
      [{ value: "1" }, { value: "2" }, { value: "3" }],
      ["101", "2", "3"],
    ],
    [
      "fees repeated by every item",
      {},
      [
        { value: "1", fees: "100" },
        { value: "2", fees: "100" },
        { value: "3", fees: "100" },
      ],
      ["101", "2", "3"],
    ],
    [
      "a fees operation then an outgoing one",
      {},
      [{ type: "FEES", value: "0" }, { value: "5" }],
      ["100", "5"],
    ],
    ["a self-send", {}, [{ type: "IN", value: "5" }, { value: "5" }], ["5", "105"]],
    ["two outgoing operations of value 0", {}, [{ value: "0" }, { value: "0" }], ["100"]],
    [
      "a fees operation then an outgoing one of value 0",
      {},
      [{ type: "FEES", value: "0" }, { value: "0" }],
      ["100"],
    ],
    ["an outgoing operation then one of value 0", {}, [{ value: "5" }, { value: "0" }], ["105"]],
    [
      "an outgoing operation of value 0 then a fees one",
      {},
      [{ value: "0" }, { type: "FEES", value: "0" }],
      ["100"],
    ],
    [
      "two delegations of value 0",
      {},
      [
        { type: "DELEGATE", value: "0" },
        { type: "DELEGATE", value: "0" },
      ],
      ["100", "0"],
    ],
    ["an item with its own fees", {}, [{ value: "1", fees: "7" }, { value: "2" }], ["8", "102"]],
    [
      "fees repeated with leading zeros",
      {},
      [
        { value: "1", fees: "0100" },
        { value: "2", fees: "0100" },
      ],
      ["101", "2"],
    ],
    [
      "a batch whose own fees add up to those of the transaction",
      { fees: "25" },
      [
        { value: "1", fees: "10" },
        { value: "2", fees: "15" },
      ],
      ["11", "17"],
    ],
  ])(
    "gives the values of %s",
    (
      _name,
      a4Overrides: Partial<A4OperationView>,
      items: Partial<A4CoinFrameworkOperation>[],
      expected: string[],
    ) => {
      const operations = fromCoinFrameworkOperations(
        "account",
        a4Operation({ fees: "100", ...a4Overrides }),
        items.map(item => eventOperation({ type: "OUT", ...item })),
      );

      const feeRows = operations.filter(
        operation =>
          operation.type === "FEES" ||
          (operation.type === "OUT" && operation.value.eq(operation.fee)),
      );

      expect(values(operations)).toEqual(expected);
      expect(feeRows.length).toBeLessThanOrEqual(1);
    },
  );

  it("charges the fees of a failed transaction once for an OUT and a FEES", () => {
    const operations = fromCoinFrameworkOperations(
      "account",
      a4Operation({ fees: "100", failed: true }),
      [eventOperation({ type: "OUT", value: "1" }), nativeFees()],
    );

    expect(values(operations)).toEqual(["100"]);
    expect(operations.map(operation => operation.hasFailed)).toEqual([true]);
  });

  const everyType = [
    ...OPERATION_TYPE_OUT_FAMILY,
    ...OPERATION_TYPE_STAKE_FAMILY,
    ...OPERATION_TYPE_IN_FAMILY,
    "NONE",
    "NFT_IN",
    "NFT_OUT",
    "SOMETHING_ELSE",
  ];

  it.each(everyType.flatMap(type => [[type, "first"] as const, [type, "last"] as const]))(
    "debits the fees of a failed transaction once with a %s operation, FEES %s",
    (type, position) => {
      const items = [eventOperation({ type, value: "0" }), nativeFees()];
      const operations = fromCoinFrameworkOperations(
        "account",
        a4Operation({ fees: "100", failed: true }),
        position === "first" ? items.reverse() : items,
      );

      expect(balanceDelta(operations)).toBe("-100");
    },
  );

  it.each(["REWARD", "WITHDRAW", "REWARD_PAYOUT"])(
    "keeps the fee of a failed transaction made of a lone %s operation",
    type => {
      const operations = fromCoinFrameworkOperations(
        "account",
        a4Operation({ fees: "100", failed: true }),
        [eventOperation({ type, value: "5" })],
      );

      expect(operations.map(operation => operation.type)).toEqual(["FEES"]);
      expect(balanceDelta(operations)).toBe("-100");
    },
  );

  it.each(["REWARD", "WITHDRAW"])(
    "keeps the type, attempted amount and recipients of a failed token %s operation",
    type => {
      const [operation] = fromCoinFrameworkOperations(
        "account",
        a4Operation({ fees: "100", failed: true }),
        [{ ...tokenOut(), type, value: "5" }],
      );

      expect(operation).toEqual(
        expect.objectContaining({
          type,
          extra: expect.objectContaining({ assetAmount: "5" }),
          recipients: ["0xBE999727A7DEA74ceeAd95cd52801f974b844C54"],
        }),
      );
    },
  );

  it.each(["NONE", "NFT_IN", "NFT_OUT"])(
    "debits the fees of a succeeded transaction with a %s operation and a FEES",
    type => {
      const operations = fromCoinFrameworkOperations("account", a4Operation({ fees: "100" }), [
        eventOperation({ type, value: "0" }),
        nativeFees(),
      ]);

      expect(balanceDelta(operations)).toBe("-100");
    },
  );

  it("debits the fees of a succeeded vote delegation once when a FEES row follows it", () => {
    const operations = fromCoinFrameworkOperations("account", a4Operation({ fees: "100" }), [
      eventOperation({ type: "DELEGATE_VOTE", value: "0" }),
      nativeFees(),
    ]);

    expect(balanceDelta(operations)).toBe("-100");
  });

  it("charges the fees of a failed transaction once for two delegations", () => {
    const operations = fromCoinFrameworkOperations(
      "account",
      a4Operation({ fees: "100", failed: true }),
      [
        eventOperation({ type: "DELEGATE", value: "0" }),
        eventOperation({ type: "DELEGATE", value: "0" }),
      ],
    );

    expect(values(operations)).toEqual(["100", "0"]);
    expect(operations.map(operation => operation.hasFailed)).toEqual([true, true]);
  });

  it.each([
    ["the token operation comes first", [tokenOut(), nativeFees()]],
    ["the native operation comes first", [nativeFees(), tokenOut()]],
  ])("keeps the fees on the native operation of a failed transaction when %s", (_name, items) => {
    const operations = fromCoinFrameworkOperations(
      "account",
      a4Operation({ fees: "100", failed: true }),
      items,
    );

    expect(values(operations.filter(operation => operation.type === "FEES"))).toEqual(["100"]);
  });

  it("allocates the inherited fees once for each fee payer", () => {
    const thirdPayer = { feesPayer: "0xbe999727a7dea74ceead95cd52801f974b844c54" };
    const operations = fromCoinFrameworkOperations(
      "account",
      a4Operation({ fees: "100", feePayer: "0xffcc5e352d7dfa5f2de4e6f2d099b202f00b7c1f" }),
      [
        eventOperation({ type: "OUT", value: "1" }),
        eventOperation({ type: "OUT", value: "2", ...thirdPayer }),
        eventOperation({ type: "OUT", value: "3", ...thirdPayer }),
      ],
      undefined,
      { accountAddress: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54" },
    );

    expect(values(operations)).toEqual(["1", "102", "3"]);
  });

  it.each([
    ...OPERATION_TYPE_IN_FAMILY,
    ...OPERATION_TYPE_OUT_FAMILY,
    ...OPERATION_TYPE_STAKE_FAMILY,
    "NONE",
    "NFT_IN",
  ])("debits the fees of two %s operations as often as those of one", type => {
    const a4Op = a4Operation({ fees: "100" });
    const item = eventOperation({ type, value: "0" });

    const one = fromCoinFrameworkOperations("account", a4Op, [item]);
    const two = fromCoinFrameworkOperations("account", a4Op, [item, item]);

    expect(balanceDelta(two)).toBe(balanceDelta(one));
  });

  it.each([
    ...OPERATION_TYPE_IN_FAMILY,
    ...OPERATION_TYPE_OUT_FAMILY,
    ...OPERATION_TYPE_STAKE_FAMILY,
    "NONE",
    "NFT_IN",
  ])("debits the fees of two failed %s operations as often as those of one", type => {
    const a4Op = a4Operation({ fees: "100", failed: true });
    const item = eventOperation({ type, value: "0" });

    const one = fromCoinFrameworkOperations("account", a4Op, [item]);
    const two = fromCoinFrameworkOperations("account", a4Op, [item, item]);

    expect(balanceDelta(two)).toBe(balanceDelta(one));
  });

  it.each([
    ["an integer string", "1000000000000000000", new BigNumber("1000000000000000000")],
    ["a safe integer number", 1000, new BigNumber(1000)],
    ["a negative string", "-5", new BigNumber(0)],
    ["a negative number", -5, new BigNumber(0)],
    ["a decimal number", 1.5, new BigNumber(0)],
    ["a decimal string", "1.5", new BigNumber(0)],
  ])("reads a staked amount that is %s", (_name, amount, expected) => {
    const [operation] = fromCoinFrameworkOperations("account", a4Operation(), [
      eventOperation({ type: "DELEGATE", details: { stake: { address: "0xvalidator", amount } } }),
    ]);

    expect(operation.extra).toEqual(
      expect.objectContaining({ stake: { address: "0xvalidator", amount: expected } }),
    );
  });

  it("revives the family extra and spreads it flat in the extra of the operation", () => {
    const reviveFamilyExtra = jest.fn(extraRaw => ({ ...extraRaw, revived: true }));

    const [operation] = fromCoinFrameworkOperations(
      "account",
      a4Operation(),
      [eventOperation({ details: { familyExtra: { rewardShards: "3" } } })],
      reviveFamilyExtra,
    );

    expect(reviveFamilyExtra).toHaveBeenCalledTimes(1);
    expect(operation.extra).toEqual(expect.objectContaining({ rewardShards: "3", revived: true }));
    expect(operation.extra).not.toHaveProperty("familyExtra");
  });
  it("numbers the transfers of each token on its own, so the first of each keeps its canonical id", () => {
    const tokenB = {
      type: "erc20",
      assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54",
      assetReference: "0xB000000000000000000000000000000000000001",
    };

    const operations = fromCoinFrameworkOperations("account", a4Operation(), [
      tokenOut(),
      eventOperation({ type: "OUT", value: "20", asset: tokenB }),
      eventOperation({ type: "OUT", value: "30", asset: tokenB }),
    ]);

    expect(operations.map(operation => operation.id)).toEqual([
      "account-0xhash-OUT",
      "account-0xhash-OUT",
      "account-0xhash-OUT-i1",
    ]);
  });

  it("reads the type of a token event without details as its ledger operation type", () => {
    const { details: _details, ...withoutDetails } = tokenOut();

    const [operation] = fromCoinFrameworkOperations("account", a4Operation(), [withoutDetails]);

    expect(operation.extra).toEqual(expect.objectContaining({ ledgerOpType: "OUT" }));
  });

  it("gives distinct ids to token events of one type whose ledger operation types differ", () => {
    const operations = fromCoinFrameworkOperations("account", a4Operation(), [
      { ...tokenOut(), details: { ledgerOpType: "FEES" } },
      tokenOut(),
    ]);

    expect(new Set(operations.map(operation => operation.id)).size).toBe(2);
  });

  it("keeps the ledger operation type given by the details of a token event", () => {
    const [operation] = fromCoinFrameworkOperations("account", a4Operation(), [
      { ...tokenOut(), details: { ledgerOpType: "FEES" } },
    ]);

    expect(operation.extra).toEqual(expect.objectContaining({ ledgerOpType: "FEES" }));
  });

  it("counts the transfers of a token whatever the case of its reference and owner", () => {
    const lower = tokenOut();
    const upper = {
      ...tokenOut(),
      asset: {
        type: "erc20",
        assetOwner: "0xBE999727A7DEA74ceeAd95cd52801f974b844C54".toUpperCase().replace("0X", "0x"),
        assetReference: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238".toLowerCase(),
      },
    };

    const operations = fromCoinFrameworkOperations("account", a4Operation(), [lower, upper]);

    expect(operations.map(operation => operation.id)).toEqual([
      "account-0xhash-OUT",
      "account-0xhash-OUT-i1",
    ]);
  });

  it("drops an NFT event that has no details", () => {
    const { details: _details, ...nft } = eventOperation({
      type: "OUT",
      asset: { type: "erc721", assetReference: "0xnft", assetOwner: "0xowner" },
    });

    expect(fromCoinFrameworkOperations("account", a4Operation(), [nft])).toEqual([]);
  });
});
