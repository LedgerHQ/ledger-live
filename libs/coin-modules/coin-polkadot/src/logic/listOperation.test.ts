import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import BigNumber from "bignumber.js";
import type { PolkadotCoinConfig } from "../config";
import { polkadotDefaults } from "../config";
import { PolkadotOperation, PolkadotOperationExtra } from "../types";
import { listOperations } from "./listOperations";

const config = {} as PolkadotCoinConfig;
const assetHubConfig: PolkadotCoinConfig = polkadotDefaults.assethub_polkadot;
const mockGetOperations = jest.fn();
const mockOperationsLogger = jest.fn();
const mockOtherNetworkCall = jest.fn();
const logger = jest.fn();
jest.mock("../network", () => {
  const { default: actualNetwork } = jest.requireActual("../network");
  const recordedNetworkFunctions = Object.fromEntries(
    Object.keys(actualNetwork).map(name => [
      name,
      (...args: unknown[]) => mockOtherNetworkCall(name, ...args),
    ]),
  );
  return {
    ...recordedNetworkFunctions,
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
  };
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

  it("gives operations of the same block and index distinct ids, events keyed by their extrinsic", async () => {
    const extra = { index: 2 } as PolkadotOperationExtra;
    mockGetOperations.mockResolvedValue([
      polkadotOperation({ type: "OUT", blockHeight: 10, hash: "0xa", extra }),
      polkadotOperation({ type: "REWARD_PAYOUT", blockHeight: 10, hash: "0xa", extra }),
      polkadotOperation({ type: "REWARD_PAYOUT", blockHeight: 10, hash: "0xb", extra }),
    ]);

    const [operations] = await listOperations(logger, config, fakeAddress, { startAt: 0 });

    expect(operations.map(op => op.id)).toEqual([
      "10-2",
      "10-2-REWARD_PAYOUT-0xa",
      "10-2-REWARD_PAYOUT-0xb",
    ]);
  });

  it("should handle empty operations array", async () => {
    const limit = 5;
    const startAt = 0;

    mockGetOperations.mockResolvedValue([]);

    const result = await listOperations(logger, config, fakeAddress, { limit, startAt });

    expect(mockGetOperations).toHaveBeenCalledTimes(1);
    expect(mockGetOperations.mock.lastCall[2]).toEqual(undefined);
    expect(result).toEqual([[], 0]);
  });

  it("makes a single indexer request whatever the number of operations", async () => {
    const operations = Array.from({ length: 50 }, (_, index) =>
      polkadotOperation({
        id: String(index),
        hash: `hash${index}`,
        value: new BigNumber(42),
        fee: new BigNumber(42),
        blockHeight: 1000 + index,
        extra: { index: 2 } as PolkadotOperationExtra,
      }),
    );
    mockGetOperations.mockResolvedValue(operations);

    const [result] = await listOperations(logger, assetHubConfig, fakeAddress, { startAt: 0 });

    expect(result).toHaveLength(50);
    expect(mockGetOperations).toHaveBeenCalledTimes(1);
    expect(mockOtherNetworkCall).not.toHaveBeenCalled();
  });

  it("keeps the fee the indexer reports, without reading the extrinsic", async () => {
    mockGetOperations.mockResolvedValue([
      polkadotOperation({ type: "OUT", value: new BigNumber(42), fee: new BigNumber(42) }),
    ]);

    const [[operation]] = await listOperations(logger, assetHubConfig, fakeAddress, { startAt: 0 });

    expect(operation.tx.fees).toBe(42n);
    expect(operation).not.toHaveProperty("details");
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

  it("exposes the pallet method, amounts and validators of a staking operation", async () => {
    mockGetOperations.mockResolvedValueOnce([
      polkadotOperation({
        extra: {
          index: 2,
          palletMethod: "staking.nominate",
          validators: ["validator1"],
          bondedAmount: new BigNumber(7),
        } as PolkadotOperationExtra,
      }),
      polkadotOperation({ id: "2", extra: { index: 3 } as PolkadotOperationExtra }),
    ]);

    const [[staking, plain]] = await listOperations(logger, config, fakeAddress, {});

    expect(staking.details).toMatchObject({
      familyExtra: {
        palletMethod: "staking.nominate",
        validators: ["validator1"],
        bondedAmount: "7",
      },
    });
    expect(plain.details).toBeUndefined();
  });
});
