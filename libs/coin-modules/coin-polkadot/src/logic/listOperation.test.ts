import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import BigNumber from "bignumber.js";
import { type PolkadotCoinConfig } from "../config";
import type { SidecarEvent, SidecarExtrinsic } from "../network/types";
import { PolkadotOperation, PolkadotOperationExtra } from "../types";
import { listOperations } from "./listOperations";

const config = {} as PolkadotCoinConfig;
const mockGetOperations = jest.fn();
const mockGetExtrinsic = jest.fn<Promise<Partial<SidecarExtrinsic>>, [number, number]>();
const mockOperationsLogger = jest.fn();
const logger = jest.fn();
jest.mock("../network", () => {
  return {
    getOperations: (
      logger: Logger,
      _config: PolkadotCoinConfig,
      accountId: string,
      addr: string,
      currency?: CryptoCurrency,
      startAt = 0,
      limit = 200,
    ) => {
      mockOperationsLogger(logger);
      return mockGetOperations(accountId, addr, currency, startAt, limit);
    },
    getExtrinsic: (_config: PolkadotCoinConfig, blockHeight: number, index: number) =>
      mockGetExtrinsic(blockHeight, index),
  };
});

const event = (pallet: string, method: string, data: unknown[]): SidecarEvent => ({
  method: { pallet, method },
  data,
});

const USDC = {
  parents: "0",
  interior: { x2: [{ palletInstance: "50" }, { generalIndex: "1337" }] },
};
const DOT = { parents: "1", interior: { here: null } };

const assetFeePaid = (asset: unknown, amount: string) => ({
  events: [
    event("assets", "Withdrawn", ["1337", "signer", amount]),
    event("assetTxPayment", "AssetTxFeePaid", ["signer", amount, "0", asset]),
  ],
});

const polkadotOperation = (overrides: Partial<PolkadotOperation>): PolkadotOperation => ({
  id: "1",
  hash: "hash1",
  type: "OUT",
  value: new BigNumber(0),
  fee: new BigNumber(0),
  senders: ["signer"],
  recipients: ["recipient"],
  blockHeight: 10,
  blockHash: null,
  date: new Date("2025-03-13T00:00:00Z"),
  accountId: "",
  extra: { index: 1 } as PolkadotOperationExtra,
  ...overrides,
});

describe("listOperations", () => {
  const fakeAddress = "iamamockaddressanddontmatteratall";

  beforeEach(() => {
    mockGetExtrinsic.mockResolvedValue({
      events: [event("transactionPayment", "TransactionFeePaid", ["signer", "1", "0"])],
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should return operations", async () => {
    const limit = 5;
    const startAt = 0;

    const mockOperations: PolkadotOperation[] = [
      {
        id: "1",
        hash: "hash1",
        type: "OUT",
        value: new BigNumber(100),
        fee: new BigNumber(1),
        senders: ["sender1"],
        recipients: ["recipient1"],
        blockHeight: 10,
        blockHash: "blockHash1",
        date: new Date("2025-03-13T00:00:00Z"),
        accountId: "accountId1",
        extra: { index: 1 } as PolkadotOperationExtra,
      },
      {
        id: "2",
        hash: "hash2",
        type: "IN",
        value: new BigNumber(50),
        fee: new BigNumber(5),
        senders: ["sender2"],
        recipients: ["recipient2"],
        blockHeight: 11,
        blockHash: "blockHash2",
        date: new Date("2025-03-13T01:00:00Z"),
        accountId: "accountId2",
        extra: { index: 1 } as PolkadotOperationExtra,
      },
    ];

    mockGetOperations.mockResolvedValue(mockOperations);

    const result = await listOperations(logger, config, fakeAddress, { limit, startAt });

    expect(mockGetOperations).toHaveBeenCalledTimes(1);
    expect(mockGetOperations.mock.lastCall[2]).toEqual(undefined);

    expect(result).toEqual([
      [
        {
          id: "10-1",
          asset: { type: "native" },
          tx: {
            hash: "hash1",
            fees: BigInt(1),
            feesAsset: { type: "native" },
            feesPayer: "sender1",
            block: {
              height: 10,
              hash: "blockHash1",
              time: new Date("2025-03-13T00:00:00Z"),
            },
            date: new Date("2025-03-13T00:00:00Z"),
            failed: false,
          },
          type: "OUT",
          value: BigInt(99),
          senders: ["sender1"],
          recipients: ["recipient1"],
        },
        {
          id: "11-1",
          asset: { type: "native" },
          tx: {
            hash: "hash2",
            fees: BigInt(5),
            feesAsset: { type: "native" },
            feesPayer: "sender2",
            block: {
              height: 11,
              hash: "blockHash2",
              time: new Date("2025-03-13T01:00:00Z"),
            },
            date: new Date("2025-03-13T01:00:00Z"),
            failed: false,
          },
          type: "IN",
          value: BigInt(50),
          senders: ["sender2"],
          recipients: ["recipient2"],
        },
      ],
      11, // The last blockHeight in the list
    ]);
  });

  it("passes the injected logger to the network layer", async () => {
    mockGetOperations.mockResolvedValue([]);

    await listOperations(logger, config, fakeAddress, { limit: 5, startAt: 0 });

    expect(mockOperationsLogger).toHaveBeenCalledWith(logger);
  });

  it("converts amounts too large for the exponential notation of BigNumber", async () => {
    const amount = "123456789012345678901234";
    mockGetOperations.mockResolvedValue([
      {
        id: "1",
        hash: "hash1",
        type: "IN",
        value: new BigNumber(amount),
        fee: new BigNumber(amount),
        senders: ["sender1"],
        recipients: ["recipient1"],
        blockHeight: 10,
        blockHash: "blockHash1",
        date: new Date("2025-03-13T00:00:00Z"),
        accountId: "accountId1",
        extra: { index: 1 } as PolkadotOperationExtra,
      },
    ]);

    const [[operation]] = await listOperations(logger, config, fakeAddress, { startAt: 0 });

    expect(operation.value).toBe(BigInt(amount));
    expect(operation.tx.fees).toBe(BigInt(amount));
  });

  it("leaves the fee out of an outgoing transfer value, as getBlock does", async () => {
    mockGetOperations.mockResolvedValue([
      polkadotOperation({
        type: "OUT",
        value: new BigNumber("18808355"),
        fee: new BigNumber("8808355"),
      }),
    ]);

    const [[operation]] = await listOperations(logger, config, fakeAddress, { startAt: 0 });

    expect(operation.value).toBe(10000000n);
    expect(operation.tx.fees).toBe(8808355n);
    expect(operation.tx.feesPayer).toBe("signer");
  });

  it.each(["NOMINATE", "BOND", "FEES"] as const)(
    "values a %s operation at zero, its fee alone being in tx.fees",
    async type => {
      mockGetOperations.mockResolvedValue([
        polkadotOperation({ type, value: new BigNumber(42), fee: new BigNumber(42) }),
      ]);

      const [[operation]] = await listOperations(logger, config, fakeAddress, { startAt: 0 });

      expect(operation.value).toBe(0n);
      expect(operation.tx.fees).toBe(42n);
      expect(operation.tx.feesPayer).toBe("signer");
    },
  );

  it("values a failed outgoing transfer at zero", async () => {
    mockGetOperations.mockResolvedValue([
      polkadotOperation({
        type: "OUT",
        value: new BigNumber(42),
        fee: new BigNumber(42),
        hasFailed: true,
      }),
    ]);

    const [[operation]] = await listOperations(logger, config, fakeAddress, { startAt: 0 });

    expect(operation.value).toBe(0n);
    expect(operation.tx.failed).toBe(true);
    expect(operation.tx.feesPayer).toBe("signer");
  });

  it("keeps the full value of an incoming transfer, whose fee the sender paid", async () => {
    mockGetOperations.mockResolvedValue([
      polkadotOperation({
        type: "IN",
        value: new BigNumber(100),
        fee: new BigNumber(7),
        senders: ["sender"],
      }),
    ]);

    const [[operation]] = await listOperations(logger, config, fakeAddress, { startAt: 0 });

    expect(operation.value).toBe(100n);
    expect(operation.tx.feesPayer).toBe("sender");
  });

  it.each(["REWARD_PAYOUT", "SLASH"] as const)(
    "names no fees payer for a %s, which no account signed",
    async type => {
      mockGetOperations.mockResolvedValue([
        polkadotOperation({ type, value: new BigNumber(100), senders: ["validatorStash"] }),
      ]);

      const [[operation]] = await listOperations(logger, config, fakeAddress, { startAt: 0 });

      expect(operation.value).toBe(100n);
      expect(operation.tx).not.toHaveProperty("feesPayer");
    },
  );

  it("should handle empty operations array", async () => {
    const limit = 5;
    const startAt = 0;

    mockGetOperations.mockResolvedValue([]);

    const result = await listOperations(logger, config, fakeAddress, { limit, startAt });

    expect(mockGetOperations).toHaveBeenCalledTimes(1);
    expect(mockGetOperations.mock.lastCall[2]).toEqual(undefined);
    expect(result).toEqual([[], 0]);
  });

  it("should handle operations with missing blockHeight", async () => {
    const limit = 5;
    const startAt = 0;

    const mockOperations: PolkadotOperation[] = [
      {
        id: "1",
        hash: "hash1",
        type: "OUT",
        value: new BigNumber(100),
        fee: new BigNumber(1),
        senders: ["sender1"],
        recipients: ["recipient1"],
        blockHeight: undefined, // Missing blockHeight
        blockHash: "blockHash1",
        date: new Date("2025-03-13T00:00:00Z"),
        accountId: "accountId1",
        extra: { index: 1 } as PolkadotOperationExtra,
      },
    ];

    mockGetOperations.mockResolvedValue(mockOperations);

    const result = await listOperations(logger, config, fakeAddress, { limit, startAt });

    expect(mockGetOperations).toHaveBeenCalledTimes(1);
    expect(mockGetOperations.mock.lastCall[2]).toEqual(undefined);

    expect(result).toEqual([
      [
        {
          id: "0-1",
          asset: { type: "native" },
          tx: {
            hash: "hash1",
            fees: BigInt(1),
            feesAsset: { type: "native" },
            feesPayer: "sender1",
            block: {
              height: 0,
              hash: "blockHash1",
              time: new Date("2025-03-13T00:00:00Z"),
            },
            date: new Date("2025-03-13T00:00:00Z"),
            failed: false,
          },
          type: "OUT",
          value: BigInt(99),
          senders: ["sender1"],
          recipients: ["recipient1"],
        },
      ],
      0,
    ]);
  });

  it("should handle a case with no startAt value", async () => {
    const limit = 5;

    const mockOperations: PolkadotOperation[] = [
      {
        id: "1",
        hash: "hash1",
        type: "OUT",
        value: new BigNumber(100),
        fee: new BigNumber(1),
        senders: ["sender1"],
        recipients: ["recipient1"],
        blockHeight: 10,
        blockHash: "blockHash1",
        date: new Date("2025-03-13T00:00:00Z"),
        accountId: "accountId1",
        extra: { index: 1 } as PolkadotOperationExtra,
      },
    ];

    mockGetOperations.mockResolvedValue(mockOperations);

    const result = await listOperations(logger, config, fakeAddress, { limit });

    expect(mockGetOperations).toHaveBeenCalledTimes(1);
    expect(mockGetOperations.mock.lastCall[2]).toEqual(undefined);

    expect(result).toEqual([
      [
        {
          id: "10-1",
          asset: { type: "native" },
          tx: {
            hash: "hash1",
            fees: BigInt(1),
            feesAsset: { type: "native" },
            feesPayer: "sender1",
            block: {
              height: 10,
              hash: "blockHash1",
              time: new Date("2025-03-13T00:00:00Z"),
            },
            date: new Date("2025-03-13T00:00:00Z"),
            failed: false,
          },
          type: "OUT",
          value: BigInt(99),
          senders: ["sender1"],
          recipients: ["recipient1"],
        },
      ],
      10,
    ]);
  });
  const assetHubConfig = { feesPayableInOtherAssets: true } as PolkadotCoinConfig;
  const fromStart = { startAt: 0 };

  describe("when Asset Hub charged the fee in another asset", () => {
    it("reports no native fee and the fee paid in the other asset", async () => {
      mockGetOperations.mockResolvedValue([
        polkadotOperation({
          type: "OUT",
          value: new BigNumber("9547608"),
          fee: new BigNumber("9547608"),
          blockHeight: 23922051,
          extra: { index: 2 } as PolkadotOperationExtra,
        }),
      ]);
      mockGetExtrinsic.mockResolvedValue(assetFeePaid(USDC, "614"));

      const [[operation]] = await listOperations(logger, assetHubConfig, fakeAddress, fromStart);

      expect(mockGetExtrinsic).toHaveBeenCalledWith(23922051, 2);
      expect(operation.value).toBe(0n);
      expect(operation.tx.fees).toBe(0n);
      expect(operation.tx.feesAsset).toEqual({ type: "native" });
      expect(operation.tx.feesPayer).toBe("signer");
      expect(operation.details).toEqual({ assetFees: { asset: USDC, amount: 614n } });
    });

    it("reports no native fee for a failed transaction either", async () => {
      mockGetOperations.mockResolvedValue([
        polkadotOperation({
          type: "OUT",
          value: new BigNumber(42),
          fee: new BigNumber(42),
          hasFailed: true,
        }),
      ]);
      mockGetExtrinsic.mockResolvedValue(assetFeePaid(USDC, "3"));

      const [[operation]] = await listOperations(logger, assetHubConfig, fakeAddress, fromStart);

      expect(operation.tx.fees).toBe(0n);
      expect(operation.tx.failed).toBe(true);
    });

    it("keeps the native fee when the signer named the native asset", async () => {
      mockGetOperations.mockResolvedValue([
        polkadotOperation({ type: "OUT", value: new BigNumber(42), fee: new BigNumber(42) }),
      ]);
      mockGetExtrinsic.mockResolvedValue(assetFeePaid(DOT, "42"));

      const [[operation]] = await listOperations(logger, assetHubConfig, fakeAddress, fromStart);

      expect(operation.tx.fees).toBe(42n);
      expect(operation).not.toHaveProperty("details");
    });
  });

  it("keeps the native fee of a transaction that paid it in the native asset", async () => {
    mockGetOperations.mockResolvedValue([
      polkadotOperation({ type: "OUT", value: new BigNumber(42), fee: new BigNumber(42) }),
    ]);

    const [[operation]] = await listOperations(logger, assetHubConfig, fakeAddress, fromStart);

    expect(operation.tx.fees).toBe(42n);
    expect(operation).not.toHaveProperty("details");
  });

  it.each([
    ["an incoming transfer, whose fee the sender paid", { type: "IN" as const }],
    ["a staking reward, which no account signed", { type: "REWARD_PAYOUT" as const }],
    ["an operation without fee", { type: "OUT" as const, fee: new BigNumber(0) }],
    ["an operation without block height", { type: "OUT" as const, blockHeight: undefined }],
  ])("does not look up the fee of %s", async (_, overrides) => {
    mockGetOperations.mockResolvedValue([
      polkadotOperation({ value: new BigNumber(42), fee: new BigNumber(42), ...overrides }),
    ]);

    await listOperations(logger, assetHubConfig, fakeAddress, fromStart);

    expect(mockGetExtrinsic).not.toHaveBeenCalled();
  });

  it.each([
    ["the flag is off", { feesPayableInOtherAssets: false }],
    ["the flag is absent", {}],
  ])(
    "does not look up the fee when %s, as the fee can only be paid in the native asset",
    async (_, networkConfig) => {
      mockGetOperations.mockResolvedValue([
        polkadotOperation({ type: "OUT", value: new BigNumber(42), fee: new BigNumber(42) }),
      ]);

      const [[operation]] = await listOperations(
        logger,
        networkConfig as PolkadotCoinConfig,
        fakeAddress,
        fromStart,
      );

      expect(mockGetExtrinsic).not.toHaveBeenCalled();
      expect(operation.tx.fees).toBe(42n);
    },
  );
});
