import type {
  AssetInfo,
  BalanceOptions,
  Operation,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/types";
import { capabilityReport } from "@ledgerhq/coin-module-framework/test-utils";
import { TypeRegistry } from "@polkadot/types";
import { hexToU8a } from "@polkadot/util";
import BigNumber from "bignumber.js";
import type { CoreTransaction, TransactionPayloadInfo } from "../types";
import { POLKADOT_NULL_ADDRESS } from "../constants";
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

jest.mock("../logic", () => ({
  ...jest.requireActual("../logic"),
  broadcast: (...args: unknown[]) => mockBroadcast(...args),
  craftTransaction: (...args: unknown[]) => mockCraftTransaction(...args),
  estimateFees: (...args: unknown[]) => mockEstimateFees(...args),
  listOperations: (...args: unknown[]) => mockListOperations(...args),
  getBlock: (...args: unknown[]) => mockGetBlock(...args),
  getBlockInfo: (...args: unknown[]) => mockGetBlockInfo(...args),
  resolveSignPayload: (...args: unknown[]) => mockResolveSignPayload(...args),
  signExtrinsic: (...args: unknown[]) => mockSignExtrinsic(...args),
  validateIntent: (...args: unknown[]) => mockValidateIntent(...args),
}));

jest.mock("../network", () => ({
  __esModule: true,
  default: {
    getBalances: (...args: unknown[]) => mockGetBalances(...args),
    getRegistry: (...args: unknown[]) => mockGetRegistry(...args),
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
      } as TransactionIntent;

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
      } as TransactionIntent);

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
      } as TransactionIntent);

      expect(mockCraftTransaction.mock.lastCall?.[3]).toMatchObject({
        mode: "send",
        useAllAmount: true,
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
      } as TransactionIntent;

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
      } as TransactionIntent);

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
        } as TransactionIntent);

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
      } as TransactionIntent);

      expect(mockCraftTransaction.mock.lastCall?.[3].amount.toFixed()).toBe("0");
    });
  });

  describe("native transfers only", () => {
    const token = {
      intentType: "transaction",
      type: "send",
      asset: { type: "token", assetReference: "1984" },
      amount: 1n,
      sender: "sender",
      recipient: "recipient",
      sequence: 0n,
    } as TransactionIntent;
    const staking = {
      ...token,
      intentType: "staking",
      type: "stake",
      asset: { type: "native" },
    } as TransactionIntent;

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it.each([
      ["a token transfer", token],
      ["a staking intent", staking],
    ])("rejects %s instead of crafting a native transfer", async (_name, intent) => {
      const api = generateApi();
      await expect(api.craftTransaction(context, intent)).rejects.toThrow(
        "only native transfers are supported",
      );
      await expect(api.estimateFees(context, intent)).rejects.toThrow(
        "only native transfers are supported",
      );
      await expect(
        api.validateIntent(context, intent, [], { customFees: { value: 1n } }),
      ).rejects.toThrow("only native transfers are supported");
      expect(mockCraftTransaction).not.toHaveBeenCalled();
      expect(mockValidateIntent).not.toHaveBeenCalled();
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
      } as TransactionIntent;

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
      } as TransactionIntent);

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
