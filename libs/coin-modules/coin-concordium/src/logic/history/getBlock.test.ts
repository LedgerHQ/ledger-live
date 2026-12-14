import { getBlock } from "./getBlock";
import { createFixtureContext } from "../../test/fixtures";

jest.mock("./getBlockInfo", () => ({
  getBlockInfo: jest.fn(),
}));

jest.mock("../../network/proxyClient", () => ({
  getBlockTransactionEvents: jest.fn(),
}));

jest.mock("@ledgerhq/concordium-core", () => ({
  decodeMemoFromCbor: jest.fn(),
}));

const { getBlockInfo: getBlockInfoMock } = jest.requireMock("./getBlockInfo");
const { getBlockTransactionEvents: getBlockTransactionEventsMock } = jest.requireMock(
  "../../network/proxyClient",
);
const { decodeMemoFromCbor: decodeMemoFromCborMock } = jest.requireMock(
  "@ledgerhq/concordium-core",
);

const context = createFixtureContext();
const SENDER = "3U6m951FWryY56SKFFHgMLGVHtJtk4VaxN7V2F9hjkR7Sg1FUx";
const RECIPIENT = "4ox4d7b4S9Mi3qA696v3yYjBQB4f6GDEVATrH9oFnoHUd5zLgh";

const BLOCK_INFO = {
  height: 1000,
  hash: "ab".repeat(32),
  time: new Date("2024-01-12T00:00:00.000Z"),
  parent: { height: 999, hash: "cd".repeat(32) },
};

const account = (address: string) => ({ type: "AddressAccount", address });

describe("getBlock", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getBlockInfoMock.mockResolvedValue(BLOCK_INFO);
    decodeMemoFromCborMock.mockReturnValue("");
  });

  it("reuses getBlockInfo for info and returns an empty transaction list for an empty block", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([]);

    // WHEN
    const result = await getBlock(context, 1000);

    // THEN
    expect(getBlockInfoMock).toHaveBeenCalledWith(context, 1000);
    expect(getBlockTransactionEventsMock).toHaveBeenCalledWith(context, BLOCK_INFO.hash);
    expect(result.info).toEqual(BLOCK_INFO);
    expect(result.transactions).toEqual([]);
  });

  it("maps a Transferred event to a signed sender/recipient operation pair with fees on the transaction", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "aa".repeat(32),
        sender: SENDER,
        cost: "601",
        result: {
          outcome: "success",
          events: [
            {
              tag: "Transferred",
              amount: "1000000",
              from: account(SENDER),
              to: account(RECIPIENT),
            },
          ],
        },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions).toEqual([
      {
        hash: "aa".repeat(32),
        failed: false,
        fees: 601n,
        feesAsset: { type: "native" },
        feesPayer: SENDER,
        operations: [
          {
            type: "transfer",
            address: SENDER,
            peer: RECIPIENT,
            asset: { type: "native" },
            amount: -1000000n,
          },
          {
            type: "transfer",
            address: RECIPIENT,
            peer: SENDER,
            asset: { type: "native" },
            amount: 1000000n,
          },
        ],
      },
    ]);
  });

  it("keeps a transfer of nothing", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "3c".repeat(32),
        sender: SENDER,
        cost: "400",
        result: {
          outcome: "success",
          events: [
            { tag: "Transferred", amount: "0", from: account(SENDER), to: account(RECIPIENT) },
          ],
        },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    const asset = { type: "native" };
    expect(transactions[0].operations).toEqual([
      { type: "transfer", address: SENDER, peer: RECIPIENT, asset, amount: 0n },
      { type: "transfer", address: RECIPIENT, peer: SENDER, asset, amount: 0n },
    ]);
  });

  it("emits a single incoming operation with no peer when the sender is a contract", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "1a".repeat(32),
        sender: SENDER,
        cost: "400",
        result: {
          outcome: "success",
          events: [
            {
              tag: "Transferred",
              amount: "5000000",
              from: { type: "AddressContract", address: { index: 1, subindex: 0 } },
              to: account(RECIPIENT),
            },
          ],
        },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions[0].operations).toEqual([
      { type: "transfer", address: RECIPIENT, asset: { type: "native" }, amount: 5000000n },
    ]);
  });

  it("emits no operations when both transfer parties are contracts", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "2b".repeat(32),
        sender: SENDER,
        cost: "400",
        result: {
          outcome: "success",
          events: [
            {
              tag: "Transferred",
              amount: "5000000",
              from: { type: "AddressContract", address: { index: 1, subindex: 0 } },
              to: { type: "AddressContract", address: { index: 2, subindex: 0 } },
            },
          ],
        },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions[0].operations).toEqual([]);
  });

  it("decodes the memo of a TransferMemo event into the transaction details", async () => {
    // GIVEN
    decodeMemoFromCborMock.mockReturnValue("Hello");
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "bb".repeat(32),
        sender: SENDER,
        cost: "700",
        result: {
          outcome: "success",
          events: [
            {
              tag: "Transferred",
              amount: "2000000",
              from: account(SENDER),
              to: account(RECIPIENT),
            },
            { tag: "TransferMemo", memo: "6548656c6c6f" },
          ],
        },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(decodeMemoFromCborMock).toHaveBeenCalledWith(Buffer.from("6548656c6c6f", "hex"));
    expect(transactions[0].details).toEqual({ memo: "Hello" });
    expect(transactions[0].operations).toHaveLength(2);
  });

  it("keeps fees and marks rejected transactions as failed with no operations", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "cc".repeat(32),
        sender: SENDER,
        cost: "500",
        result: { outcome: "reject", rejectReason: { tag: "AmountTooLarge" } },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions).toEqual([
      {
        hash: "cc".repeat(32),
        failed: true,
        fees: 500n,
        feesAsset: { type: "native" },
        feesPayer: SENDER,
        operations: [],
      },
    ]);
  });

  it("charges a sponsored transaction to its sponsor, at the sponsor's cost", async () => {
    // GIVEN
    const sponsor = "2zJ1DNrhhdrcNN4XAGaWq3Ziw2pKvKgUC1Ua67aZVGg4A111PX";
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "ab".repeat(32),
        sender: SENDER,
        cost: "0",
        sponsorDetails: { sponsor, cost: "800" },
        result: { outcome: "success", events: [] },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions[0]).toMatchObject({
      fees: 800n,
      feesAsset: { type: "native" },
      feesPayer: sponsor,
    });
  });

  it("charges the sender when the sponsor details are null", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "ab".repeat(32),
        sender: SENDER,
        cost: "601",
        sponsorDetails: null,
        result: { outcome: "success", events: [] },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions[0]).toMatchObject({ fees: 601n, feesPayer: SENDER });
  });

  describe("events that move CCD without a transfer", () => {
    const CONTRACT = { type: "AddressContract", address: { index: 1, subindex: 0 } };
    const native = { type: "native" };

    const operationsOf = async (events: object[], sender: string | null = SENDER) => {
      getBlockTransactionEventsMock.mockResolvedValue([
        { hash: "2c".repeat(32), sender, cost: "400", result: { outcome: "success", events } },
      ]);
      const { transactions } = await getBlock(context, 1000);
      return transactions[0].operations;
    };

    it("takes the amount of a contract call from the account that called it", async () => {
      expect(
        await operationsOf([
          {
            tag: "Updated",
            amount: "500000",
            address: CONTRACT.address,
            instigator: account(SENDER),
          },
        ]),
      ).toEqual([{ type: "transfer", address: SENDER, asset: native, amount: -500000n }]);
    });

    it.each([
      ["less than it was sent", "20", [{ address: SENDER, amount: -80n }]],
      ["all it was sent", "100", []],
      ["more than it was sent", "107", [{ address: SENDER, amount: 7n }]],
    ])("nets a deposit with the payout of a contract that returns %s", async (_, payout, net) => {
      const operations = await operationsOf([
        { tag: "Interrupted", address: CONTRACT.address },
        { tag: "Transferred", amount: payout, from: CONTRACT, to: account(SENDER) },
        { tag: "Resumed", address: CONTRACT.address, success: true },
        { tag: "Updated", amount: "100", address: CONTRACT.address, instigator: account(SENDER) },
      ]);

      expect(operations).toEqual(
        net.map(({ address, amount }) => ({ type: "transfer", address, asset: native, amount })),
      );
    });

    it("keeps the accounts a contract pays apart", async () => {
      const operations = await operationsOf([
        { tag: "Transferred", amount: "30", from: CONTRACT, to: account(RECIPIENT) },
        { tag: "Updated", amount: "100", address: CONTRACT.address, instigator: account(SENDER) },
      ]);

      expect(operations).toEqual([
        { type: "transfer", address: RECIPIENT, asset: native, amount: 30n },
        { type: "transfer", address: SENDER, asset: native, amount: -100n },
      ]);
    });

    it("takes the amount of a contract initialization from the sender", async () => {
      expect(await operationsOf([{ tag: "ContractInitialized", amount: "700" }])).toEqual([
        { type: "transfer", address: SENDER, asset: native, amount: -700n },
      ]);
    });

    it("sums the releases of a scheduled transfer", async () => {
      expect(
        await operationsOf([
          {
            tag: "TransferredWithSchedule",
            from: SENDER,
            to: RECIPIENT,
            amount: [
              [2088927886725, "3000000"],
              [253402300799000, "1000000"],
            ],
          },
        ]),
      ).toEqual([
        { type: "transfer", address: SENDER, peer: RECIPIENT, asset: native, amount: -4000000n },
        { type: "transfer", address: RECIPIENT, peer: SENDER, asset: native, amount: 4000000n },
      ]);
    });

    it("takes a shielded amount from the account", async () => {
      expect(
        await operationsOf([
          { tag: "EncryptedSelfAmountAdded", account: SENDER, newAmount: "c0de", amount: "40" },
        ]),
      ).toEqual([{ type: "transfer", address: SENDER, asset: native, amount: -40n }]);
    });

    it("returns an unshielded amount to the account", async () => {
      expect(
        await operationsOf([
          { tag: "EncryptedAmountsRemoved", account: SENDER, newAmount: "c0de", upToIndex: 0 },
          { tag: "AmountAddedByDecryption", account: SENDER, amount: "15" },
        ]),
      ).toEqual([{ type: "transfer", address: SENDER, asset: native, amount: 15n }]);
    });

    it.each([
      ["a call that carries no CCD", { tag: "Updated", amount: "0", instigator: account(SENDER) }],
      ["a call made by a contract", { tag: "Updated", amount: "500", instigator: CONTRACT }],
      ["an initialization without a deposit", { tag: "ContractInitialized", amount: "0" }],
      [
        "a payout of nothing",
        { tag: "Transferred", amount: "0", from: CONTRACT, to: account(SENDER) },
      ],
    ])("reports no operation for %s", async (_name, event) => {
      expect(await operationsOf([event])).toEqual([]);
    });
  });

  it("represents non-transfer transaction types with no operations", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "dd".repeat(32),
        sender: SENDER,
        cost: "300",
        type: { type: "accountTransaction", contents: "registerData" },
        result: { outcome: "success", events: [{ tag: "DataRegistered", data: "abcd" }] },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions[0].operations).toEqual([]);
    expect(transactions[0].failed).toBe(false);
    expect(transactions[0].fees).toBe(300n);
    expect(transactions[0].details).toBeUndefined();
  });

  it("charges the fee of a PLT transfer in CCD", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "fa".repeat(32),
        sender: SENDER,
        cost: "900",
        type: { type: "accountTransaction", contents: "tokenUpdate" },
        result: { outcome: "success", events: [{ tag: "TokenTransfer", tokenId: "trUSDT" }] },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions[0]).toMatchObject({
      fees: 900n,
      feesAsset: { type: "native" },
      feesPayer: SENDER,
    });
  });

  it("skips the memo when CBOR decoding fails but keeps the transfer operations", async () => {
    // GIVEN
    decodeMemoFromCborMock.mockImplementation(() => {
      throw new Error("bad cbor");
    });
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "ee".repeat(32),
        sender: SENDER,
        cost: "700",
        result: {
          outcome: "success",
          events: [
            {
              tag: "Transferred",
              amount: "2000000",
              from: account(SENDER),
              to: account(RECIPIENT),
            },
            { tag: "TransferMemo", memo: "zz" },
          ],
        },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions[0].details).toBeUndefined();
    expect(transactions[0].operations).toHaveLength(2);
  });

  it("omits feesPayer when the summary has no sender", async () => {
    // GIVEN
    getBlockTransactionEventsMock.mockResolvedValue([
      {
        hash: "ff".repeat(32),
        sender: null,
        cost: "0",
        result: { outcome: "success", events: [] },
      },
    ]);

    // WHEN
    const { transactions } = await getBlock(context, 1000);

    // THEN
    expect(transactions[0]).toEqual({
      hash: "ff".repeat(32),
      failed: false,
      fees: 0n,
      feesAsset: { type: "native" },
      operations: [],
    });
  });
});
