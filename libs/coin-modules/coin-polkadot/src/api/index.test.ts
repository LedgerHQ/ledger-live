import type {
  AssetInfo,
  BalanceOptions,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/types";
import { capabilityReport } from "@ledgerhq/coin-module-framework/test-utils";
import { TypeRegistry, type GenericExtrinsic } from "@polkadot/types";
import type { AnyTuple } from "@polkadot/types/types";
import type { CoreTransaction } from "../types";
import { createMockPolkadotContext, polkadotMainnetConfigValue } from "../test/config.fixture";
import { createApi } from ".";

const context = createMockPolkadotContext();

// Module-level mocks for logic functions that need to be spied on
const mockBroadcast = jest.fn();
const mockCraftTransaction = jest.fn();
const mockEstimateFees = jest.fn();
const mockCraftEstimationTransaction = jest.fn();
const mockListOperations = jest.fn();
const mockGetBlock = jest.fn();
const mockGetBlockInfo = jest.fn();

jest.mock("../logic", () => ({
  ...jest.requireActual("../logic"),
  broadcast: (...args: unknown[]) => mockBroadcast(...args),
  craftTransaction: (...args: unknown[]) => mockCraftTransaction(...args),
  estimateFees: (...args: unknown[]) => mockEstimateFees(...args),
  craftEstimationTransaction: (...args: unknown[]) => mockCraftEstimationTransaction(...args),
  listOperations: (...args: unknown[]) => mockListOperations(...args),
  getBlock: (...args: unknown[]) => mockGetBlock(...args),
  getBlockInfo: (...args: unknown[]) => mockGetBlockInfo(...args),
}));

function generateApi() {
  return createApi("polkadot");
}

describe("index", () => {
  // Absent, raising "<name> is not supported" through the resolver — exhaustive by `toEqual`.
  it("omits the capabilities the chain has none of", async () => {
    await expect(capabilityReport(generateApi(), context)).resolves.toEqual({
      supported: ["getBlock", "getBlockInfo", "validateAddress"],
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
        listOperations: expect.any(Function),
        validateAddress: expect.any(Function),
        craftTransactionData: expect.any(Function),
        lastBlock: expect.any(Function),
      });
    });
  });

  describe("combine", () => {
    it.each([undefined, ""])("should throw an error when pubkey is %s", pubkey => {
      const api = generateApi();
      expect(() =>
        api.combine(context, "", [""], pubkey === undefined ? undefined : { pubkey }),
      ).toThrow("UnsupportedMethod");
    });
  });

  describe("broadcast", () => {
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
    it("should craft a transaction", async () => {
      const api = generateApi();

      const intent = {
        amount: 456717762531n,
        recipient: "12JHbw1vnXxqsD6U5yA3u9Kqvp9A7Zi3qM2rhAreZqP5zUmS",
      } as TransactionIntent;

      const extrinsic = {
        toHex: () => "0x1234",
      } as unknown as GenericExtrinsic<AnyTuple>;

      const registry = new TypeRegistry();
      jest.spyOn(registry, "createType").mockReturnValue(extrinsic);
      mockCraftTransaction.mockResolvedValue({
        unsigned: {
          version: 0,
        },
        registry,
      } as CoreTransaction);

      const tx = await api.craftTransaction(context, intent);
      expect(tx).toEqual({ transaction: extrinsic.toHex() });
    });

    it("forwards the currency id the api was created with", async () => {
      mockCraftTransaction.mockClear();
      const registry = new TypeRegistry();
      jest
        .spyOn(registry, "createType")
        .mockReturnValue({ toHex: () => "0x1234" } as unknown as GenericExtrinsic<AnyTuple>);
      mockCraftTransaction.mockResolvedValue({ unsigned: { version: 0 }, registry });

      await createApi("westend").craftTransaction(context, {
        amount: 1n,
        sender: "sender",
        recipient: "recipient",
      } as TransactionIntent);

      expect(mockCraftTransaction).toHaveBeenCalledTimes(1);
      expect(mockCraftTransaction.mock.lastCall?.[4]).toBe("westend");
    });
  });

  describe("estimateFees", () => {
    it("should estimate fees", async () => {
      const api = generateApi();

      const intent = {
        amount: 456717762531n,
        sender: "12JHbw1vnXxqsD6U5yA3u9Kqvp9A7Zi3qM2rhAreZqP5zUmS",
      } as TransactionIntent;

      const fees = 1n;
      mockEstimateFees.mockResolvedValue(fees);

      mockCraftEstimationTransaction.mockResolvedValue({} as CoreTransaction);

      const feeEstimation = await api.estimateFees(context, intent);
      expect(feeEstimation.value).toEqual(fees);
    });

    it("forwards the currency id the api was created with", async () => {
      const tx = {} as CoreTransaction;
      mockCraftEstimationTransaction.mockResolvedValue(tx);
      mockEstimateFees.mockResolvedValue(1n);

      await createApi("westend").estimateFees(context, {
        amount: 1n,
        sender: "sender",
      } as TransactionIntent);

      expect(mockCraftEstimationTransaction).toHaveBeenCalledWith(
        polkadotMainnetConfigValue,
        "sender",
        1n,
        "westend",
      );
      expect(mockEstimateFees).toHaveBeenCalledWith(polkadotMainnetConfigValue, tx, "westend");
    });
  });

  describe("listOperations", () => {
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
