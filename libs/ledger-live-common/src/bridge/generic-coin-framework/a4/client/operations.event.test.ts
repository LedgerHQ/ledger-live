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

  describe("with the supported token standards", () => {
    const owner = "0xBE999727A7DEA74ceeAd95cd52801f974b844C54";
    const tokenTransfer = {
      type: "OUT",
      asset: { type: "erc20", assetReference: "0xtoken", assetOwner: owner },
      value: "500",
      senders: [owner],
      recipients: ["0xffcc5e352D7dFa5f2De4E6F2D099b202F00b7c1f"],
    };
    const tokenTransaction = () => a4Operation([eventPart([nativeOut(), tokenTransfer])]);

    it("keeps the token operation when its standard is listed", () => {
      const operations = adaptA4OperationToLiveOperation(
        "acc",
        owner,
        tokenTransaction(),
        { chain: "listed-standard-chain" },
        ["erc20"],
      );

      expect(operations.map(op => [op.type, op.value.toString()])).toEqual([
        ["OUT", "1021"],
        ["OUT", "500"],
      ]);
    });

    it.each([
      ["empty", []],
      ["not matching", ["bep20"]],
    ])("ignores the token operation and keeps the native one when the list is %s", (_, list) => {
      const operations = adaptA4OperationToLiveOperation(
        "acc",
        owner,
        tokenTransaction(),
        { chain: `ignored-standard-chain-${list.length}` },
        list,
      );

      expect(operations.map(op => [op.type, op.value.toString(), op.fee.toString()])).toEqual([
        ["OUT", "1021", "21"],
      ]);
    });

    it.each([
      ["empty", []],
      ["not matching", ["bep20"]],
    ])("keeps the native operation without its token fee when the list is %s", (_, list) => {
      const tokenFee = { type: "erc20", assetReference: "0xtoken", assetOwner: owner };
      const a4Op = a4Operation([eventPart([nativeOut({ fees: "50", feesAsset: tokenFee })])], {
        feeAsset: "erc20.0xtoken",
      });

      const [operation] = adaptA4OperationToLiveOperation(
        "acc",
        owner,
        a4Op,
        { chain: `ignored-fee-standard-chain-${list.length}` },
        list,
      );

      expect(operation.value.toString()).toEqual("1000");
      expect(operation.extra).not.toHaveProperty("feeAmount");
      expect(operation.extra).toHaveProperty("feeAsset", tokenFee);
    });

    const stranger = "0xffcc5e352D7dFa5f2De4E6F2D099b202F00b7c1f";
    const incoming = { ...tokenTransfer, type: "IN", senders: [stranger], recipients: [owner] };
    const feesRow = [["FEES", "21", false]];

    it.each([
      ["the account paid the fee", [tokenTransfer], { feePayer: owner }, {}, feesRow],
      ["no payer is given and no payer rule applies", [tokenTransfer], {}, {}, feesRow],
      ["no payer is given and the account only receives", [incoming], {}, {}, []],
      [
        "the transfer is tagged NFT_OUT",
        [{ ...tokenTransfer, details: { ledgerOpType: "NFT_OUT" } }],
        { feePayer: owner },
        {},
        feesRow,
      ],
      [
        "the transfer is tagged NFT_IN",
        [{ ...tokenTransfer, details: { ledgerOpType: "NFT_IN" } }],
        { feePayer: owner },
        {},
        feesRow,
      ],
      [
        "the transfer is tagged IN",
        [{ ...tokenTransfer, details: { ledgerOpType: "IN" } }],
        { feePayer: owner },
        {},
        feesRow,
      ],
      [
        "the transaction failed",
        [{ ...tokenTransfer, failed: true }],
        { feePayer: owner, failed: true },
        {},
        [["FEES", "21", true]],
      ],
      [
        "the event holds several unsupported transfers",
        [tokenTransfer, { ...tokenTransfer, value: "7" }],
        { feePayer: owner },
        {},
        feesRow,
      ],
      [
        "the fee is zero",
        [{ ...tokenTransfer, fees: "0" }],
        { feePayer: owner, fees: "0" },
        {},
        [],
      ],
      ["another account paid the fee", [tokenTransfer], { feePayer: stranger }, {}, []],
      [
        "its sender paid the fee of an incoming transfer",
        [incoming],
        { feePayer: stranger },
        {},
        [],
      ],
      [
        "a payer rule applies and no payer is given",
        [tokenTransfer],
        {},
        { feesPayerRule: { accountAddress: owner } },
        [],
      ],
    ])(
      "gives the fee rows of an unsupported transfer when %s",
      (_, items, overrides, context, expected) => {
        const operations = adaptA4OperationToLiveOperation(
          "acc",
          owner,
          a4Operation([eventPart(items)], overrides),
          { chain: "fee-rows-chain", ...context },
          [],
        );

        expect(operations.map(op => [op.type, op.value.toString(), op.hasFailed])).toEqual(
          expected,
        );
      },
    );

    describe("for an unsupported transfer that pays its fee in a token", () => {
      const nftTransfer = { ...tokenTransfer, asset: { ...tokenTransfer.asset, type: "erc721" } };
      const tokenFee = { type: "erc20", assetReference: "0xfee", assetOwner: owner };
      const transaction = () =>
        a4Operation([eventPart([{ ...nftTransfer, fees: "50", feesAsset: tokenFee }])], {
          feePayer: owner,
          feeAsset: "erc20.0xfee",
        });

      it("gives no operation when the fee token is not listed", () => {
        const operations = adaptA4OperationToLiveOperation(
          "acc",
          owner,
          transaction(),
          { chain: "unlisted-fee-token-chain" },
          [],
        );

        expect(operations).toEqual([]);
      });

      it("keeps the fee metadata for the token fee row when the fee token is listed", () => {
        const [operation] = adaptA4OperationToLiveOperation(
          "acc",
          owner,
          transaction(),
          { chain: "listed-fee-token-chain" },
          ["erc20"],
        );

        expect([operation.type, operation.value.toString(), operation.fee.toString()]).toEqual([
          "FEES",
          "0",
          "0",
        ]);
        expect(operation.extra).toHaveProperty("feeAsset", tokenFee);
        expect(operation.extra).toHaveProperty("feeAmount", "50");
      });
    });

    it("keeps only the family details of an unsupported transfer on its fee row", () => {
      const details = {
        internal: true,
        assetAmount: "500",
        assetSenders: [owner],
        stake: { amount: "5" },
        familyExtra: { shard: "3" },
      };
      const a4Op = a4Operation([eventPart([{ ...tokenTransfer, details }])], { feePayer: owner });

      const [operation] = adaptA4OperationToLiveOperation(
        "acc",
        owner,
        a4Op,
        { chain: "details-chain" },
        [],
      );

      expect(operation.type).toEqual("FEES");
      expect(operation.extra).not.toHaveProperty("internal");
      expect(operation.extra).not.toHaveProperty("assetAmount");
      expect(operation.extra).not.toHaveProperty("assetSenders");
    });

    it.each([
      ["before", [tokenTransfer, nativeOut()]],
      ["after", [nativeOut(), tokenTransfer]],
    ])(
      "gives the same operation whether an unsupported transfer comes %s a native one",
      (_, items) => {
        const operations = adaptA4OperationToLiveOperation(
          "acc",
          owner,
          a4Operation([eventPart(items)], { feePayer: owner }),
          { chain: "order-chain" },
          [],
        );

        expect(operations.map(op => [op.type, op.value.toString(), op.fee.toString()])).toEqual([
          ["OUT", "1021", "21"],
        ]);
      },
    );

    it("logs once per chain and standard that an event asset is ignored", () => {
      const context = { chain: "logged-once-chain" };

      adaptA4OperationToLiveOperation("acc", owner, tokenTransaction(), context, []);
      adaptA4OperationToLiveOperation("acc", owner, tokenTransaction(), context, []);

      expect(jest.mocked(logA4).mock.calls).toEqual([
        [
          {
            level: "warn",
            message:
              "A4 asset of the token standard erc20 is not supported on this chain, ignoring it",
            decision: "asset_standard_unsupported",
            chain: "logged-once-chain",
          },
        ],
      ]);
    });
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
    supportedTokens: [],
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
