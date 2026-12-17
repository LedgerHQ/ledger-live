import {
  CoinModuleApi,
  BalanceOptions,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/types";
import { withDefaults } from "@ledgerhq/coin-module-framework/api/index";
import { createApi, createSponsoredSendApi } from ".";
import { TronCoinConfig, TronContext } from "../config";
import type { TronMemo, TronTxData } from "../types";
import {
  broadcast,
  combine,
  craftRawTransaction,
  craftTransaction,
  estimateFees,
  estimateTronifyFees,
  getAccountInfo,
  getBalance,
  lastBlock,
  listFeeOptions,
  listOperations,
  buildEnergyRentRequest,
  checkEnergyRentEligibility,
} from "../logic";
import { TRONIFY_FEE_OPTION_ID } from ".";
import { TRONIFY_PAY_ASSET } from "../logic/constants";
import { findBlock, getLastBlock } from "../network";

jest.mock("../logic", () => ({
  buildEnergyRentRequest: jest.fn(),
  checkEnergyRentEligibility: jest.fn(),
  broadcast: jest.fn(),
  combine: jest.fn(),
  craftRawTransaction: jest.fn((rawDataHex: string) => ({ transaction: rawDataHex })),
  craftTransaction: jest.fn(),
  estimateFees: jest.fn(),
  estimateTronifyFees: jest.fn(),
  getAccountInfo: jest.fn(),
  getBalance: jest.fn(),
  listFeeOptions: jest.fn(),
  listOperations: jest.fn().mockResolvedValue({ items: [], next: undefined }),
  lastBlock: jest.fn(),
}));

const mockEstimateFees = jest.mocked(estimateFees);
const mockEstimateTronifyFees = jest.mocked(estimateTronifyFees);
const mockListFeeOptions = jest.mocked(listFeeOptions);

jest.mock("../network", () => ({
  defaultFetchParams: { minTimestamp: 0 },
  findBlock: jest.fn().mockResolvedValue({ time: new Date(0) }),
  getLastBlock: jest.fn(),
}));

const mockFindBlock = jest.mocked(findBlock);
const mockGetLastBlock = jest.mocked(getLastBlock);

describe("createApi", () => {
  it("omits the capabilities the chain has none of", () => {
    const impl = createApi();

    for (const method of ["call", "register", "getRewards"] as const) {
      expect(impl).not.toHaveProperty(method);
    }
  });

  const mockRawConfig = jest.fn<Promise<TronCoinConfig>, []>();
  const withEnergyRentConfigured = (energyRent: unknown) =>
    mockRawConfig.mockResolvedValue({
      explorer: { url: "iamaurl" },
      status: { type: "active" },
      energyRent,
    } as unknown as TronCoinConfig);

  // craftRawTransaction resolves the provider from `await context.config()` — must seed via this.
  const rawTxContext: TronContext = {
    logger: jest.fn(),
    config: mockRawConfig,
  };

  it("craftRawTransaction delegates the pre-built Tronify payment tx through to the logic layer", async () => {
    withEnergyRentConfigured({
      provider: "tronify",
      tronify: { url: "https://open.tronify.io", sourceFlag: "ledgerLive" },
    });
    const impl = createApi();
    const rawDataHex = "0a02abcd220812345678";

    await expect(
      impl.craftRawTransaction(rawTxContext, rawDataHex, "TSender", "pubkey", 0n),
    ).resolves.toEqual({ transaction: rawDataHex });
    expect(craftRawTransaction).toHaveBeenCalledWith(rawDataHex);
  });

  it("craftRawTransaction refuses when no energy-rent provider is configured", async () => {
    withEnergyRentConfigured(undefined);
    const impl = createApi();

    await expect(
      impl.craftRawTransaction(rawTxContext, "0a02abcd220812345678", "TSender", "pubkey", 0n),
    ).rejects.toThrow(/energy-rent/i);
    expect(craftRawTransaction).not.toHaveBeenCalled();
  });

  it("craftRawTransaction refuses an unsupported provider (unvalidated remote config must not open raw-signing)", async () => {
    withEnergyRentConfigured({ provider: "rogue-provider" });
    const impl = createApi();

    await expect(
      impl.craftRawTransaction(rawTxContext, "0a02abcd220812345678", "TSender", "pubkey", 0n),
    ).rejects.toThrow(/unsupported energy-rent provider/i);
    expect(craftRawTransaction).not.toHaveBeenCalled();
  });

  const mockTronConfig: TronCoinConfig = {
    explorer: { url: "iamaurl" },
    status: { type: "active" },
  } as TronCoinConfig;

  const context: TronContext = {
    config: jest.fn().mockResolvedValue(mockTronConfig),
    logger: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should resolve the coin config from the context and thread it down", async () => {
    const api: CoinModuleApi<TronCoinConfig, TronMemo, TronTxData> = withDefaults(createApi());
    await api.getBalance(context, "address");

    expect(context.config).toHaveBeenCalled();
    expect(getBalance).toHaveBeenCalledWith(context.logger, mockTronConfig, "address");
  });

  it("should pass parameters correctly", async () => {
    const api: CoinModuleApi<TronCoinConfig, TronMemo, TronTxData> = withDefaults(createApi());
    const intent: TransactionIntent<TronMemo, TronTxData> = {
      intentType: "transaction",
      type: "send",
      sender: "sender",
      recipient: "recipient",
      amount: BigInt(10),
      asset: {
        type: "trc10",
        assetReference: "1002000",
      },
      data: { type: "tron" },
    };
    // Simulate calling all methods
    await api.broadcast(context, "transaction");
    api.combine(context, "tx", ["signature"], { pubkey: "pubkey" });
    await api.craftTransaction(context, intent);
    await api.estimateFees(context, intent);
    await api.getBalance(context, "address");
    await api.getAccountInfo!(context, "address");
    await api.lastBlock(context);
    const minHeight = 14;
    await api.listOperations(context, "address", { minHeight, order: "asc" });

    // Test that each of the methods was called with correct arguments, threading the config
    expect(broadcast).toHaveBeenCalledWith(context.logger, mockTronConfig, "transaction");
    expect(combine).toHaveBeenCalledWith("tx", ["signature"]);
    expect(mockEstimateFees).toHaveBeenCalledWith(context.logger, mockTronConfig, intent);
    expect(craftTransaction).toHaveBeenCalledWith(
      context.logger,
      mockTronConfig,
      intent,
      undefined,
    );
    expect(getBalance).toHaveBeenCalledWith(context.logger, mockTronConfig, "address");
    expect(getAccountInfo).toHaveBeenCalledWith(context.logger, mockTronConfig, "address");
    expect(lastBlock).toHaveBeenCalledWith(context.logger, mockTronConfig);
    expect(listOperations).toHaveBeenCalledWith(context.logger, mockTronConfig, "address", {
      limit: 200,
      minTimestamp: 0,
      order: "asc",
      cursor: undefined,
    });
  });

  describe("listOperations minHeight lookup", () => {
    const api = () => withDefaults(createApi());

    it("starts from the timestamp of the minHeight block", async () => {
      mockFindBlock.mockResolvedValueOnce({ height: 14, hash: "h", time: new Date(5_000) });
      await api().listOperations(context, "address", { minHeight: 14 });

      expect(mockFindBlock).toHaveBeenCalledWith(context.logger, mockTronConfig, 14);
      expect(listOperations).toHaveBeenCalledWith(
        context.logger,
        mockTronConfig,
        "address",
        expect.objectContaining({ minTimestamp: 5_000 }),
      );
    });

    it("fails the call on a transport failure instead of walking from timestamp 0", async () => {
      mockFindBlock.mockRejectedValueOnce(new Error("timeout of 60000ms exceeded"));

      await expect(api().listOperations(context, "address", { minHeight: 14 })).rejects.toThrow(
        "timeout of 60000ms exceeded",
      );
      expect(listOperations).not.toHaveBeenCalled();
    });

    it("starts just after the chain tip when the minHeight block is not produced yet", async () => {
      mockFindBlock.mockResolvedValueOnce(null);
      mockGetLastBlock.mockResolvedValueOnce({ height: 13, hash: "tip", time: new Date(9_000) });
      await api().listOperations(context, "address", { minHeight: 14 });

      expect(listOperations).toHaveBeenCalledWith(
        context.logger,
        mockTronConfig,
        "address",
        expect.objectContaining({ minTimestamp: 9_001 }),
      );
    });

    it("looks the block up again when the tip reached minHeight in the meantime", async () => {
      mockFindBlock
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ height: 14, hash: "h", time: new Date(12_000) });
      mockGetLastBlock.mockResolvedValueOnce({ height: 15, hash: "tip", time: new Date(15_000) });
      await api().listOperations(context, "address", { minHeight: 14 });

      expect(mockFindBlock).toHaveBeenCalledTimes(2);
      expect(listOperations).toHaveBeenCalledWith(
        context.logger,
        mockTronConfig,
        "address",
        expect.objectContaining({ minTimestamp: 12_000 }),
      );
    });

    it("fails the call when the tip lookup fails", async () => {
      mockFindBlock.mockResolvedValueOnce(null);
      mockGetLastBlock.mockRejectedValueOnce(new Error("network down"));

      await expect(api().listOperations(context, "address", { minHeight: 14 })).rejects.toThrow(
        "network down",
      );
      expect(listOperations).not.toHaveBeenCalled();
    });
  });

  it("should throw when limit > 200", async () => {
    const api: CoinModuleApi<TronCoinConfig, TronMemo, TronTxData> = withDefaults(createApi());
    await expect(
      api.listOperations(context, "address", { minHeight: 0, limit: 201 }),
    ).rejects.toThrow("limit must be <= 200 for Tron (TronGrid API restriction)");
    expect(listOperations).not.toHaveBeenCalled();
  });

  it("should not throw when limit is exactly 200", async () => {
    const api: CoinModuleApi<TronCoinConfig, TronMemo, TronTxData> = withDefaults(createApi());
    await expect(
      api.listOperations(context, "address", { minHeight: 0, limit: 200 }),
    ).resolves.toEqual({
      items: [],
      next: undefined,
    });
    expect(listOperations).toHaveBeenCalledWith(
      context.logger,
      mockTronConfig,
      "address",
      expect.objectContaining({ limit: 200, minTimestamp: 0 }),
    );
  });

  describe("estimateFees routing", () => {
    const mockFeeEstimation = { value: 1_000_000n };

    beforeEach(() => {
      mockEstimateFees.mockResolvedValue(mockFeeEstimation);
      mockEstimateTronifyFees.mockResolvedValue(mockFeeEstimation);
    });

    const trc20Intent: TransactionIntent<TronMemo, TronTxData> = {
      intentType: "transaction",
      type: "send",
      sender: "sender",
      recipient: "recipient",
      amount: BigInt(1000),
      asset: { type: "trc20", assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t" },
      data: { type: "tron" },
    };

    it("should call estimateFees when no feeOption is provided", async () => {
      const api = createApi();
      await api.estimateFees(context, trc20Intent, {});

      expect(mockEstimateFees).toHaveBeenCalledWith(context.logger, mockTronConfig, trc20Intent);
      expect(mockEstimateTronifyFees).not.toHaveBeenCalled();
    });

    it("should call estimateTronifyFees when feeOptionId is TRONIFY_FEE_OPTION_ID", async () => {
      const api = createApi();
      await api.estimateFees(context, trc20Intent, {
        feeOption: { feeOptionId: TRONIFY_FEE_OPTION_ID },
      });

      expect(mockEstimateTronifyFees).toHaveBeenCalledWith(
        context.logger,
        mockTronConfig,
        trc20Intent,
        "USDT",
      );
      expect(mockEstimateFees).not.toHaveBeenCalled();
    });

    it("should call estimateFees when feeOptionId is an unknown value", async () => {
      const api = createApi();
      await api.estimateFees(context, trc20Intent, { feeOption: { feeOptionId: "unknown" } });

      expect(mockEstimateFees).toHaveBeenCalledWith(context.logger, mockTronConfig, trc20Intent);
      expect(mockEstimateTronifyFees).not.toHaveBeenCalled();
    });
  });

  describe("listFeeOptions", () => {
    const trc20Intent: TransactionIntent<TronMemo, TronTxData> = {
      intentType: "transaction",
      type: "send",
      sender: "sender",
      recipient: "recipient",
      amount: BigInt(1000),
      asset: { type: "trc20", assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t" },
      data: { type: "tron" },
    };

    it("delegates to the logic layer with the context and intent and returns its result", async () => {
      const feeOptions = [{ id: TRONIFY_FEE_OPTION_ID, feeAsset: { type: "native" as const } }];
      mockListFeeOptions.mockResolvedValue(feeOptions);
      const api = createApi();

      await expect(api.listFeeOptions!(context, trc20Intent)).resolves.toBe(feeOptions);
      expect(mockListFeeOptions).toHaveBeenCalledWith(context, trc20Intent);
    });
  });

  describe("getBalance", () => {
    it("should throw an exception when options is provided", async () => {
      const api = withDefaults(createApi());
      await expect(
        api.getBalance(context, "random address", {} as unknown as BalanceOptions),
      ).rejects.toMatchObject({ name: "InvalidParameterError" });
    });
  });
});

test("createApi does not carry the energy-rent seam methods (they live in createSponsoredSendApi)", () => {
  const api = createApi() as unknown as Record<string, unknown>;
  expect(api.craftEnergyRentTransaction).toBeUndefined();
  expect(api.submitEnergyRentPayment).toBeUndefined();
  expect(api.readRentDelivery).toBeUndefined();
  expect(api.checkSponsoredTransfer).toBeUndefined();
  expect(api.isEnergyDelivered).toBeUndefined();
  expect(api.estimateSponsoredFeeQuote).toBeUndefined();
  expect(api.buildEnergyRentRequest).toBeUndefined();
});

test("createSponsoredSendApi exposes the energy-rent seam methods", () => {
  const seamContext: TronContext = {
    logger: jest.fn(),
    config: jest.fn<Promise<TronCoinConfig>, []>(),
  };
  const seam = createSponsoredSendApi(seamContext) as unknown as Record<string, unknown>;
  expect(typeof seam.listFeeOptions).toBe("function");
  expect(typeof seam.craftEnergyRentTransaction).toBe("function");
  expect(typeof seam.submitEnergyRentPayment).toBe("function");
  expect(typeof seam.readRentDelivery).toBe("function");
  expect(typeof seam.isRentSettled).toBe("function");
  expect(typeof seam.checkSponsoredTransfer).toBe("function");
  expect(typeof seam.describeSentTransfer).toBe("function");
  expect(typeof seam.readSentTransfer).toBe("function");
  expect(typeof seam.isTransferRefused).toBe("function");
  expect(typeof seam.isEnergyDelivered).toBe("function");
  expect(typeof seam.estimateSponsoredFeeQuote).toBe("function");
  expect(typeof seam.buildEnergyRentRequest).toBe("function");
  expect(typeof seam.getEnergyRentSignaturePayload).toBe("function");
  expect(typeof seam.buildSignedEnergyRentTransaction).toBe("function");
  expect(typeof seam.rentPayment).toBe("function");
  expect(typeof seam.reservationDedupKey).toBe("function");
  expect(typeof seam.classifyRentOrderError).toBe("function");
  expect(typeof seam.checkEligibility).toBe("function");
  expect(typeof seam.paysFeeIn).toBe("function");
  expect(seam).toMatchObject({
    feeOptionId: TRONIFY_FEE_OPTION_ID,
    providerName: "Tronify",
    providerTermsUrl: "https://www.tronify.io/#/Terms",
    waivesErrorKeys: ["gasLimit"],
    waivesWarningKeys: ["amount"],
  });
});

test("createSponsoredSendApi hands the fee and top-up approved on Review to the energy-rent request", async () => {
  const config = {} as TronCoinConfig;
  const seamContext: TronContext = {
    logger: jest.fn(),
    config: jest.fn<Promise<TronCoinConfig>, []>().mockResolvedValue(config),
  };
  const intent = { type: "send" } as unknown as TransactionIntent<TronMemo, TronTxData>;

  await createSponsoredSendApi(seamContext).buildEnergyRentRequest(
    intent,
    3_210_580n,
    "tronify",
    800_000n,
  );

  expect(jest.mocked(buildEnergyRentRequest)).toHaveBeenCalledWith(
    seamContext.logger,
    config,
    intent,
    3_210_580n,
    "USDT",
    800_000n,
  );
});

test("createSponsoredSendApi.checkEligibility resolves Tronify's answer for the configured provider", async () => {
  const config = {} as TronCoinConfig;
  const seamContext: TronContext = {
    logger: jest.fn(),
    config: jest.fn<Promise<TronCoinConfig>, []>().mockResolvedValue(config),
  };
  jest.mocked(checkEnergyRentEligibility).mockResolvedValueOnce("blocked");

  await expect(createSponsoredSendApi(seamContext).checkEligibility()).resolves.toBe("blocked");
  expect(jest.mocked(checkEnergyRentEligibility)).toHaveBeenCalledWith(seamContext.logger, config);
});

test("createSponsoredSendApi.checkEligibility rejects when the check fails", async () => {
  const seamContext: TronContext = {
    logger: jest.fn(),
    config: jest.fn<Promise<TronCoinConfig>, []>().mockResolvedValue({} as TronCoinConfig),
  };
  jest.mocked(checkEnergyRentEligibility).mockRejectedValueOnce(new Error("timeout"));

  await expect(createSponsoredSendApi(seamContext).checkEligibility()).rejects.toThrow("timeout");
});

test("createSponsoredSendApi.paysFeeIn is true for the asset Tronify takes, USDT TRC20, only", () => {
  const seam = createSponsoredSendApi({
    logger: jest.fn(),
    config: jest.fn<Promise<TronCoinConfig>, []>(),
  });

  expect(seam.paysFeeIn({ type: "trc20", assetReference: TRONIFY_PAY_ASSET.assetReference })).toBe(
    true,
  );
  expect(seam.paysFeeIn({ type: "trc20", assetReference: "TOther" })).toBe(false);
  expect(seam.paysFeeIn({ type: "trc10", assetReference: TRONIFY_PAY_ASSET.assetReference })).toBe(
    false,
  );
  expect(seam.paysFeeIn({ type: "native" })).toBe(false);
});
