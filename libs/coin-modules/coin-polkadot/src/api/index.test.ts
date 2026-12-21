import type {
  AssetInfo,
  BalanceOptions,
  MemoNotSupported,
  Operation,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/types";
import { capabilityReport } from "@ledgerhq/coin-module-framework/test-utils";
import { TypeRegistry } from "@polkadot/types";
import { hexToU8a } from "@polkadot/util";
import BigNumber from "bignumber.js";
import type { CoreTransaction, PolkadotTxData, TransactionPayloadInfo } from "../types";
import { POLKADOT_NULL_ADDRESS, getFeesSafetyBuffer } from "../constants";
import { createMockPolkadotContext, polkadotMainnetConfigValue } from "../test/config.fixture";
import { createApi } from ".";

const context = createMockPolkadotContext();

const mockBroadcast = jest.fn();
const mockCraftTransaction = jest.fn();
const mockEstimateFees = jest.fn();
const mockListOperations = jest.fn();
const mockGetBlock = jest.fn();
const mockGetBlockInfo = jest.fn();
const mockResolveSignPayload = jest.fn();
const mockSignExtrinsic = jest.fn();
const mockValidateIntent = jest.fn();
const mockGetBalances = jest.fn();
const mockGetRegistry = jest.fn();
const mockGetAccount = jest.fn();

jest.mock("../logic/broadcast", () => ({
  broadcast: (...args: unknown[]) => mockBroadcast(...args),
}));
jest.mock("../logic/craftTransaction", () => ({
  ...jest.requireActual("../logic/craftTransaction"),
  craftTransaction: (...args: unknown[]) => mockCraftTransaction(...args),
}));
jest.mock("../logic/estimateFees", () => ({
  estimateFees: (...args: unknown[]) => mockEstimateFees(...args),
}));
jest.mock("../logic/listOperations", () => ({
  listOperations: (...args: unknown[]) => mockListOperations(...args),
}));
jest.mock("../logic/getBlock", () => ({
  ...jest.requireActual("../logic/getBlock"),
  getBlock: (...args: unknown[]) => mockGetBlock(...args),
}));
jest.mock("../logic/getBlockInfo", () => ({
  getBlockInfo: (...args: unknown[]) => mockGetBlockInfo(...args),
}));
jest.mock("../logic/signTransaction", () => ({
  ...jest.requireActual("../logic/signTransaction"),
  resolveSignPayload: (...args: unknown[]) => mockResolveSignPayload(...args),
  signExtrinsic: (...args: unknown[]) => mockSignExtrinsic(...args),
}));
jest.mock("../logic/validateIntent", () => ({
  ...jest.requireActual("../logic/validateIntent"),
  validateIntent: (...args: unknown[]) => mockValidateIntent(...args),
}));

jest.mock("../network", () => ({
  __esModule: true,
  default: {
    getBalances: (...args: unknown[]) => mockGetBalances(...args),
    getRegistry: (...args: unknown[]) => mockGetRegistry(...args),
    getAccount: (...args: unknown[]) => mockGetAccount(...args),
  },
}));

const sampleUnsigned: TransactionPayloadInfo = {
  address: "12JHbw1vnXxqsD6U5yA3u9Kqvp9A7Zi3qM2rhAreZqP5zUmS",
  blockHash: "0x1234",
  era: "0x00",
  genesisHash: "0x91b171bb158e2d3848fa23a9f1c25182fb8e20313b2c1eb49219da7a70ce90c3",
  method: "0x050300",
  nonce: 3,
  specVersion: "0x00000001",
  transactionVersion: "0x00000001",
  version: 4,
  mode: 1,
  metadataHash: new Uint8Array([1, 2, 3]),
};

function generateApi() {
  return createApi("polkadot");
}

describe("index", () => {
  it("omits the capabilities the chain has none of", async () => {
    await expect(capabilityReport(generateApi(), context)).resolves.toEqual({
      supported: [
        "getBlock",
        "getBlockInfo",
        "getNextSequence",
        "validateAddress",
        "validateIntent",
      ],
      inconsistent: [],
    });
  });

  describe("createApi", () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("declares every method the chain supports", () => {
      const api = generateApi();
      expect(api).toEqual({
        broadcast: expect.any(Function),
        combine: expect.any(Function),
        craftTransaction: expect.any(Function),
        estimateFees: expect.any(Function),
        getBalance: expect.any(Function),
        getBlock: expect.any(Function),
        getBlockInfo: expect.any(Function),
        getNextSequence: expect.any(Function),
        listOperations: expect.any(Function),
        validateAddress: expect.any(Function),
        validateIntent: expect.any(Function),
        craftTransactionData: expect.any(Function),
        lastBlock: expect.any(Function),
      });
    });
  });

  describe("combine", () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it.each([{ signatures: [] }, { signatures: [""] }, { signatures: ["sig1", "sig2"] }])(
      "throws when signatures is $signatures",
      async ({ signatures }) => {
        const api = generateApi();
        await expect(api.combine(context, "{}", signatures)).rejects.toThrow(
          "combine expects exactly one signature",
        );
      },
    );

    it("signs the parsed unsigned payload with the registry", async () => {
      const api = generateApi();
      const registry = new TypeRegistry();
      mockGetRegistry.mockResolvedValueOnce({ registry });
      mockSignExtrinsic.mockResolvedValueOnce("0xsigned");

      const serialized = JSON.stringify({
        unsigned: { ...sampleUnsigned, metadataHash: "0x010203" },
        payload: "0xdeadbeef",
        metadataBlob: "0xblob",
      });

      const combined = await api.combine(context, serialized, ["abcd"]);

      expect(combined).toBe("0xsigned");
      expect(mockGetRegistry).toHaveBeenCalledWith(polkadotMainnetConfigValue, "polkadot");
      expect(mockSignExtrinsic).toHaveBeenCalledWith(sampleUnsigned, hexToU8a("0xabcd"), registry);
    });
  });

  describe("combine signature format", () => {
    it("accepts a 0x-prefixed signature", async () => {
      mockGetRegistry.mockResolvedValueOnce({ registry: new TypeRegistry() });
      mockSignExtrinsic.mockResolvedValueOnce("0xsigned");
      const serialized = JSON.stringify({
        unsigned: { ...sampleUnsigned, metadataHash: "0x010203" },
        payload: "0xdeadbeef",
        metadataBlob: "0xblob",
      });

      await generateApi().combine(context, serialized, ["0xabcd"]);

      expect(mockSignExtrinsic).toHaveBeenCalledWith(
        expect.anything(),
        hexToU8a("0xabcd"),
        expect.anything(),
      );
    });
  });

  describe("getNextSequence", () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("returns the account nonce as a bigint", async () => {
      mockGetBalances.mockResolvedValueOnce({ nonce: 7 });

      const seq = await generateApi().getNextSequence(context, "sender");

      expect(seq).toBe(7n);
      expect(mockGetBalances).toHaveBeenCalledWith(
        polkadotMainnetConfigValue,
        "sender",
        "polkadot",
      );
    });
  });

  describe("broadcast", () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("should broadcast a transaction using broadcast from logic", async () => {
      const api = generateApi();

      mockBroadcast.mockResolvedValueOnce("");

      const transaction = "some random string";
      await api.broadcast(context, transaction);

      expect(mockBroadcast).toHaveBeenCalledTimes(1);
      expect(mockBroadcast).toHaveBeenCalledWith(
        polkadotMainnetConfigValue,
        transaction,
        "polkadot",
      );
    });

    it("forwards the currency id the api was created with", async () => {
      mockBroadcast.mockResolvedValueOnce("");

      await createApi("westend").broadcast(context, "some random string");

      expect(mockBroadcast).toHaveBeenCalledWith(
        polkadotMainnetConfigValue,
        "some random string",
        "westend",
      );
    });
  });

  describe("craftTransaction", () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("crafts and serializes the unsigned transaction with resolved metadata", async () => {
      const api = generateApi();

      const intent = {
        intentType: "transaction",
        type: "send",
        asset: { type: "native" },
        amount: 456717762531n,
        sender: "sender",
        recipient: "12JHbw1vnXxqsD6U5yA3u9Kqvp9A7Zi3qM2rhAreZqP5zUmS",
        sequence: 3n,
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>;

      const registry = new TypeRegistry();
      const coreTx = { unsigned: sampleUnsigned, registry } as CoreTransaction;
      mockCraftTransaction.mockResolvedValueOnce(coreTx);
      mockResolveSignPayload.mockResolvedValueOnce({
        unsigned: sampleUnsigned,
        payload: new Uint8Array([0xde, 0xad]),
        metadataBlob: "0xblob",
      });

      const tx = await api.craftTransaction(context, intent);
      expect(JSON.parse(tx.transaction)).toEqual({
        unsigned: { ...sampleUnsigned, metadataHash: "0x010203" },
        payload: "0xdead",
        metadataBlob: "0xblob",
      });
      expect(mockCraftTransaction).toHaveBeenCalledWith(
        polkadotMainnetConfigValue,
        "sender",
        3,
        expect.objectContaining({
          mode: "send",
          amount: new BigNumber("456717762531"),
          recipient: "12JHbw1vnXxqsD6U5yA3u9Kqvp9A7Zi3qM2rhAreZqP5zUmS",
        }),
        "polkadot",
      );
    });

    it("forwards the currency id and resolves nonce when sequence is omitted", async () => {
      const registry = new TypeRegistry();
      const coreTx = { unsigned: sampleUnsigned, registry } as CoreTransaction;
      mockGetBalances.mockResolvedValueOnce({ nonce: 5 });
      mockCraftTransaction.mockResolvedValueOnce(coreTx);
      mockResolveSignPayload.mockResolvedValueOnce({
        unsigned: sampleUnsigned,
        payload: new Uint8Array([0x01]),
        metadataBlob: "0x",
      });

      await createApi("westend").craftTransaction(context, {
        intentType: "transaction",
        type: "send",
        asset: { type: "native" },
        amount: 1n,
        sender: "sender",
        recipient: "recipient",
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>);

      expect(mockCraftTransaction).toHaveBeenCalledTimes(1);
      expect(mockCraftTransaction.mock.lastCall?.[2]).toBe(5);
      expect(mockCraftTransaction.mock.lastCall?.[4]).toBe("westend");
    });

    it("crafts a transferAll when sending the maximum", async () => {
      const registry = new TypeRegistry();
      mockCraftTransaction.mockResolvedValueOnce({ unsigned: sampleUnsigned, registry });
      mockResolveSignPayload.mockResolvedValueOnce({
        unsigned: sampleUnsigned,
        payload: new Uint8Array([0x01]),
        metadataBlob: "0x",
      });

      await generateApi().craftTransaction(context, {
        intentType: "transaction",
        type: "send",
        asset: { type: "native" },
        amount: 0n,
        useAllAmount: true,
        sender: "sender",
        recipient: "recipient",
        sequence: 1n,
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>);

      expect(mockCraftTransaction.mock.lastCall?.[3]).toMatchObject({
        mode: "send",
        useAllAmount: true,
      });
    });

    it("looks up controller state for bond when isFirstBond is not provided", async () => {
      const registry = new TypeRegistry();
      const coreTx = { unsigned: sampleUnsigned, registry } as CoreTransaction;
      mockGetAccount.mockResolvedValueOnce({ controller: null, numSlashingSpans: 0 });
      mockCraftTransaction.mockResolvedValueOnce(coreTx);
      mockResolveSignPayload.mockResolvedValueOnce({
        unsigned: sampleUnsigned,
        payload: new Uint8Array([0x01]),
        metadataBlob: "0x",
      });

      await createApi("assethub_polkadot").craftTransaction(context, {
        intentType: "transaction",
        type: "bond",
        asset: { type: "native" },
        amount: 500n,
        sender: "sender",
        recipient: "recipient",
        sequence: 1n,
        data: { type: "polkadot", mode: "bond" },
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>);

      expect(mockGetAccount).toHaveBeenCalledTimes(1);
      expect(mockCraftTransaction.mock.lastCall?.[3]).toMatchObject({
        mode: "bond",
        isFirstBond: true,
      });
    });
  });

  describe("estimateFees", () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockGetBalances.mockResolvedValue({ nonce: 0 });
    });

    it("should estimate fees", async () => {
      const api = generateApi();

      const intent = {
        intentType: "transaction",
        type: "send",
        asset: { type: "native" },
        amount: 456717762531n,
        sender: "12JHbw1vnXxqsD6U5yA3u9Kqvp9A7Zi3qM2rhAreZqP5zUmS",
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>;

      const fees = 1n;
      mockEstimateFees.mockResolvedValueOnce(fees);
      mockCraftTransaction.mockResolvedValueOnce({} as CoreTransaction);

      const feeEstimation = await api.estimateFees(context, intent);
      expect(feeEstimation.value).toEqual(fees);
    });

    it("forwards the currency id the api was created with", async () => {
      const tx = {} as CoreTransaction;
      mockCraftTransaction.mockResolvedValueOnce(tx);
      mockEstimateFees.mockResolvedValueOnce(1n);
      mockGetBalances.mockResolvedValueOnce({ nonce: 9 });

      await createApi("westend").estimateFees(context, {
        intentType: "transaction",
        type: "send",
        asset: { type: "native" },
        amount: 1n,
        sender: "sender",
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>);

      expect(mockCraftTransaction).toHaveBeenCalledWith(
        polkadotMainnetConfigValue,
        "sender",
        9,
        expect.objectContaining({ mode: "send" }),
        "westend",
      );
      expect(mockGetBalances).toHaveBeenCalledWith(polkadotMainnetConfigValue, "sender", "westend");
      expect(mockEstimateFees).toHaveBeenCalledWith(polkadotMainnetConfigValue, tx, "westend");
    });

    it.each([70n, 0n])(
      "estimates at the intent sequence %s, the nonce the crafted transaction carries",
      async sequence => {
        mockCraftTransaction.mockResolvedValueOnce({} as CoreTransaction);
        mockEstimateFees.mockResolvedValueOnce(1n);

        await generateApi().estimateFees(context, {
          intentType: "transaction",
          type: "send",
          asset: { type: "native" },
          amount: 1n,
          sender: "sender",
          sequence,
        } as TransactionIntent<MemoNotSupported, PolkadotTxData>);

        expect(mockGetBalances).not.toHaveBeenCalled();
        expect(mockCraftTransaction.mock.lastCall?.[2]).toBe(Number(sequence));
      },
    );

    it("estimates a negative amount as zero, which the codec accepts", async () => {
      mockCraftTransaction.mockResolvedValueOnce({} as CoreTransaction);
      mockEstimateFees.mockResolvedValueOnce(1n);

      await generateApi().estimateFees(context, {
        intentType: "transaction",
        type: "send",
        asset: { type: "native" },
        amount: -5n,
        sender: "sender",
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>);

      expect(mockCraftTransaction.mock.lastCall?.[3].amount.toFixed()).toBe("0");
    });
  });

  describe("staking modes reach craftTransaction", () => {
    const stakingIntent = (
      mode: NonNullable<PolkadotTxData["mode"]>,
      data: Partial<PolkadotTxData> = {},
      overrides: Partial<TransactionIntent<MemoNotSupported, PolkadotTxData>> = {},
    ) =>
      ({
        intentType: "transaction",
        type: mode,
        asset: { type: "native" },
        amount: 7n,
        sender: "sender",
        recipient: "",
        sequence: 1n,
        data: { type: "polkadot", mode, ...data },
        ...overrides,
      }) as TransactionIntent<MemoNotSupported, PolkadotTxData>;

    beforeEach(() => {
      jest.clearAllMocks();
      mockCraftTransaction.mockResolvedValue({
        unsigned: sampleUnsigned,
        registry: new TypeRegistry(),
      });
      mockResolveSignPayload.mockResolvedValue({
        unsigned: sampleUnsigned,
        payload: new Uint8Array([0x01]),
        metadataBlob: "0x",
      });
      mockGetAccount.mockResolvedValue({
        controller: "sender",
        numSlashingSpans: 3,
        spendableBalance: new BigNumber(100_000_000_000),
        lockedBalance: new BigNumber(50),
        unlockingBalance: new BigNumber(20),
      });
    });

    it("validates a nomination without validators instead of failing its fee estimate", async () => {
      mockEstimateFees.mockResolvedValueOnce(1n);
      mockValidateIntent.mockResolvedValueOnce({ errors: {}, warnings: {} });

      await generateApi().validateIntent(context, stakingIntent("nominate"), []);

      expect(mockCraftTransaction.mock.lastCall?.[3]).toMatchObject({
        mode: "nominate",
        validators: [],
      });
      expect(mockValidateIntent).toHaveBeenCalled();
    });

    it.each<[string, TransactionIntent<MemoNotSupported, PolkadotTxData>, PolkadotTxData]>([
      [
        "carries the Polkadot data of the intent",
        stakingIntent("nominate", { validators: ["v1"] }),
        { type: "polkadot", mode: "nominate", validators: ["v1"] },
      ],
      [
        "derives the mode from an intent without Polkadot data",
        (({ data: _data, ...intent }) => intent)(stakingIntent("bond")) as TransactionIntent<
          MemoNotSupported,
          PolkadotTxData
        >,
        { type: "polkadot", mode: "bond" },
      ],
    ])("craftTransactionData %s", async (_name, intent, expected) => {
      expect(await generateApi().craftTransactionData(context, intent)).toEqual(expected);
    });

    it("estimates a nomination with placeholder targets, so malformed ones reach validation", async () => {
      mockEstimateFees.mockResolvedValueOnce(1n);
      mockValidateIntent.mockResolvedValueOnce({ errors: {}, warnings: {} });

      await generateApi().validateIntent(
        context,
        stakingIntent("nominate", { validators: ["not-an-address", "v2"] }),
        [],
      );

      expect(mockCraftTransaction.mock.lastCall?.[3]).toMatchObject({
        mode: "nominate",
        validators: [POLKADOT_NULL_ADDRESS, POLKADOT_NULL_ADDRESS],
      });
    });

    it.each<[string, TransactionIntent<MemoNotSupported, PolkadotTxData>, Record<string, unknown>]>(
      [
        [
          "a first bond with its reward destination",
          stakingIntent(
            "bond",
            { isFirstBond: true, rewardDestination: "Staked" },
            { recipient: "payee" },
          ),
          { mode: "bond", isFirstBond: true, rewardDestination: "Staked", recipient: "payee" },
        ],
        ["an unbond", stakingIntent("unbond"), { mode: "unbond", amount: new BigNumber(7) }],
        ["a rebond", stakingIntent("rebond"), { mode: "rebond", amount: new BigNumber(7) }],
        [
          "a nomination",
          stakingIntent("nominate", { validators: ["v1", "v2"] }),
          { mode: "nominate", validators: ["v1", "v2"] },
        ],
        [
          "a reward claim",
          stakingIntent("claimReward", { era: "12", validators: ["stash"] }),
          { mode: "claimReward", era: "12", validators: ["stash"] },
        ],
        [
          "a withdrawal, reading the slashing spans from the account",
          stakingIntent("withdrawUnbonded"),
          { mode: "withdrawUnbonded", numSlashingSpans: 3 },
        ],
        ["a chill", stakingIntent("chill"), { mode: "chill" }],
        ["a set controller", stakingIntent("setController"), { mode: "setController" }],
      ],
    )("crafts %s", async (_name, intent, args) => {
      await generateApi().craftTransaction(context, intent);

      expect(mockCraftTransaction.mock.lastCall?.[3]).toMatchObject(args);
    });

    it.each([
      ["an unbond", "unbond", "30"],
      ["a rebond", "rebond", "20"],
    ] as const)("crafts the maximum of %s from the account state", async (_name, mode, amount) => {
      await generateApi().craftTransaction(
        context,
        stakingIntent(mode, {}, { amount: 999n, useAllAmount: true }),
      );

      expect(mockCraftTransaction.mock.lastCall?.[3].amount.toFixed()).toBe(amount);
    });

    it("crafts the maximum bond as spendable minus the given fees and the safety buffer", async () => {
      await generateApi().craftTransaction(
        context,
        stakingIntent("bond", { isFirstBond: false }, { amount: 0n, useAllAmount: true }),
        { customFees: { value: 5n } },
      );

      const buffer = BigInt(getFeesSafetyBuffer(await context.config()).toFixed());
      expect(mockCraftTransaction.mock.lastCall?.[3].amount.toFixed()).toBe(
        (100_000_000_000n - 5n - buffer).toString(),
      );
      expect(mockEstimateFees).not.toHaveBeenCalled();
    });

    it.each([
      ["an unbond", "unbond", 30n],
      ["a rebond", "rebond", 20n],
      ["a bond, net of the fee and the safety buffer", "bond", undefined],
    ] as const)(
      "estimates the maximum of %s as the amount to send",
      async (_name, mode, amount) => {
        mockEstimateFees.mockResolvedValueOnce(9n);

        const estimation = await generateApi().estimateFees(
          context,
          stakingIntent(mode, { isFirstBond: false }, { amount: 999n, useAllAmount: true }),
        );

        const buffer = BigInt(getFeesSafetyBuffer(await context.config()).toFixed());
        expect(estimation).toEqual({
          value: 9n,
          parameters: { amount: amount ?? 100_000_000_000n - 9n - buffer },
        });
      },
    );

    it("estimates a maximum bond the fee would overdraw as zero", async () => {
      mockGetAccount.mockResolvedValueOnce({
        controller: "sender",
        spendableBalance: new BigNumber(3),
        lockedBalance: new BigNumber(0),
        unlockingBalance: new BigNumber(0),
      });
      mockEstimateFees.mockResolvedValueOnce(9n);

      const estimation = await generateApi().estimateFees(
        context,
        stakingIntent("bond", { isFirstBond: false }, { amount: 0n, useAllAmount: true }),
      );

      expect(estimation.parameters).toEqual({ amount: 0n });
    });

    it.each([
      ["a staking amount that is not a maximum", "unbond", false],
      ["a maximum send", "send", true],
      ["a maximum withdrawal, which carries no amount", "withdrawUnbonded", true],
    ] as const)("estimates no amount for %s", async (_name, mode, useAllAmount) => {
      mockEstimateFees.mockResolvedValueOnce(9n);

      const estimation = await generateApi().estimateFees(
        context,
        stakingIntent(mode, {}, { useAllAmount }),
      );

      expect(estimation).toEqual({ value: 9n });
    });

    it("estimates no amount for a maximum send without Polkadot data", async () => {
      mockEstimateFees.mockResolvedValueOnce(9n);
      const { data: _data, ...intent } = stakingIntent("send", {}, { useAllAmount: true });

      const estimation = await generateApi().estimateFees(
        context,
        intent as TransactionIntent<MemoNotSupported, PolkadotTxData>,
      );

      expect(estimation).toEqual({ value: 9n });
    });

    it("estimates the fee of a maximum bond when none is given, then crafts with it", async () => {
      mockEstimateFees.mockResolvedValueOnce(9n);

      await generateApi().craftTransaction(
        context,
        stakingIntent("bond", { isFirstBond: false }, { amount: 0n, useAllAmount: true }),
      );

      const buffer = BigInt(getFeesSafetyBuffer(await context.config()).toFixed());
      expect(mockEstimateFees).toHaveBeenCalledTimes(1);
      expect(mockCraftTransaction.mock.lastCall?.[3].amount.toFixed()).toBe(
        (100_000_000_000n - 9n - buffer).toString(),
      );
    });
  });

  describe("unsupported intents", () => {
    const token = {
      intentType: "transaction",
      type: "send",
      asset: { type: "token", assetReference: "1984" },
      amount: 1n,
      sender: "sender",
      recipient: "recipient",
      sequence: 0n,
    } as TransactionIntent<MemoNotSupported, PolkadotTxData>;
    const genericStaking = {
      ...token,
      intentType: "staking",
      type: "stake",
      asset: { type: "native" },
    } as TransactionIntent<MemoNotSupported, PolkadotTxData>;

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it.each([
      ["a token transfer", token, "only native assets are supported"],
      [
        "a staking intent with no Polkadot mode",
        genericStaking,
        "unsupported staking intent: stake",
      ],
    ])("rejects %s instead of crafting a native transfer", async (_name, intent, message) => {
      const api = generateApi();
      await expect(api.craftTransaction(context, intent)).rejects.toThrow(message);
      await expect(api.estimateFees(context, intent)).rejects.toThrow(message);
      await expect(
        api.validateIntent(context, intent, [], { customFees: { value: 1n } }),
      ).rejects.toThrow(message);
      expect(mockCraftTransaction).not.toHaveBeenCalled();
      expect(mockValidateIntent).not.toHaveBeenCalled();
    });

    it("accepts a staking intent that names its Polkadot mode", async () => {
      mockCraftTransaction.mockResolvedValueOnce({} as CoreTransaction);
      mockEstimateFees.mockResolvedValueOnce(1n);

      await generateApi().estimateFees(context, {
        ...genericStaking,
        data: { type: "polkadot", mode: "chill" },
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>);

      expect(mockCraftTransaction.mock.lastCall?.[3]).toMatchObject({ mode: "chill" });
    });
  });

  describe("validateIntent", () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("uses customFees without re-estimating when provided", async () => {
      const validationResult = {
        errors: {},
        warnings: {},
        estimatedFees: 123n,
        amount: 100n,
        totalSpent: 223n,
      };
      mockValidateIntent.mockResolvedValueOnce(validationResult);

      const intent = {
        intentType: "transaction",
        type: "send",
        asset: { type: "native" },
        amount: 100n,
        sender: "sender",
        recipient: "recipient",
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>;

      const res = await generateApi().validateIntent(
        context,
        intent,
        [{ value: 1000n, asset: { type: "native" } }],
        { customFees: { value: 123n } },
      );

      expect(res).toEqual(validationResult);
      expect(mockEstimateFees).not.toHaveBeenCalled();
      expect(mockValidateIntent).toHaveBeenCalledWith(
        context,
        "polkadot",
        intent,
        [{ value: 1000n, asset: { type: "native" } }],
        123n,
      );
    });
  });

  describe("estimateFees recipient", () => {
    it("estimates with the null address, so an unencodable recipient does not throw", async () => {
      mockGetBalances.mockResolvedValueOnce({ nonce: 0 });
      mockCraftTransaction.mockResolvedValueOnce({});
      mockEstimateFees.mockResolvedValueOnce(5n);

      await generateApi().estimateFees(context, {
        intentType: "transaction",
        type: "send",
        asset: { type: "native" },
        amount: 100n,
        sender: "sender",
        recipient: "not-an-address",
      } as TransactionIntent<MemoNotSupported, PolkadotTxData>);

      expect(mockCraftTransaction.mock.lastCall?.[3]).toMatchObject({
        recipient: POLKADOT_NULL_ADDRESS,
      });
    });
  });

  describe("listOperations", () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    describe("pagination", () => {
      const op = (id: string) => ({ id }) as Operation;
      const all = [op("30-1"), op("20-1"), op("10-1")];

      beforeEach(() => {
        mockListOperations.mockResolvedValue([all, 10]);
      });

      it("returns the first page and a cursor on the last returned operation", async () => {
        const page = await generateApi().listOperations(context, "addr", {
          minHeight: 0,
          limit: 2,
        });

        expect(page).toEqual({ items: [all[0], all[1]], next: "20-1" });
      });

      it("resumes after the cursor and stops when exhausted", async () => {
        const page = await generateApi().listOperations(context, "addr", {
          minHeight: 0,
          limit: 2,
          cursor: "20-1",
        });

        expect(page).toEqual({ items: [all[2]] });
      });

      it("rejects a cursor that is not in the list", async () => {
        await expect(
          generateApi().listOperations(context, "addr", { minHeight: 0, cursor: "unknown" }),
        ).rejects.toThrow("Unknown operations cursor");
      });
    });

    it("returns every operation in a single page", async () => {
      const api = generateApi();

      mockListOperations.mockResolvedValue([[], 2]);
      const result = await api.listOperations(context, "some random address", { minHeight: 0 });
      expect(result).toEqual({ items: [] });
    });

    it("lets the indexer client choose the page size, as the indexer rejects zero", async () => {
      const api = generateApi();
      mockListOperations.mockResolvedValue([[], 0]);

      await api.listOperations(context, "some random address", { minHeight: 42, limit: 0 });

      expect(mockListOperations.mock.lastCall[3]).toEqual({ startAt: 42 });
    });

    it("passes the context logger to the logic layer", async () => {
      const api = generateApi();
      const logger = jest.fn();
      mockListOperations.mockResolvedValue([[], 2]);

      await api.listOperations(
        createMockPolkadotContext(polkadotMainnetConfigValue, logger),
        "some random address",
        { minHeight: 0 },
      );

      expect(mockListOperations.mock.lastCall[0]).toBe(logger);
    });
  });

  describe("getBlock", () => {
    it("returns the block of the logic layer for the given height", async () => {
      const block = { info: { height: 42, hash: "0x42", time: new Date(0) }, transactions: [] };
      mockGetBlock.mockResolvedValueOnce(block);

      await expect(generateApi().getBlock(context, 42)).resolves.toBe(block);
      expect(mockGetBlock).toHaveBeenCalledWith(polkadotMainnetConfigValue, 42);
    });
  });

  describe("validateAddress", () => {
    it("validates against the SS58 prefix of the context's network", async () => {
      const westendAddress = "5CWxM4P2jSh17EBBscV9XNmxynnEsAP4B5qSYTBNiU8XD7XZ";
      const westendContext = createMockPolkadotContext({
        ...polkadotMainnetConfigValue,
        ss58Prefix: 42,
      });
      const api = createApi("polkadot");

      await expect(api.validateAddress(westendContext, westendAddress)).resolves.toBe(true);
      await expect(api.validateAddress(context, westendAddress)).resolves.toBe(false);
    });
  });

  describe("getBlockInfo", () => {
    it("returns the block info of the logic layer for the given height", async () => {
      const info = { height: 42, hash: "0x42", time: new Date(0) };
      mockGetBlockInfo.mockResolvedValueOnce(info);

      await expect(generateApi().getBlockInfo(context, 42)).resolves.toBe(info);
      expect(mockGetBlockInfo).toHaveBeenCalledWith(polkadotMainnetConfigValue, 42);
    });
  });

  describe("getBalance", () => {
    it.each([
      {
        title: "empty object",
        options: {} as unknown as BalanceOptions,
      },
      {
        title: "regular object",
        options: {
          includeAssets: (_assetInfo: AssetInfo) => true,
        } as unknown as BalanceOptions,
      },
    ])("should throw an exception when options is provided as $title", async ({ options }) => {
      const api = generateApi();
      await expect(api.getBalance(context, "random address", options)).rejects.toMatchObject({
        name: "InvalidParameterError",
      });
    });
  });
});
