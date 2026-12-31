import BigNumber from "bignumber.js";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { getCryptoCurrencyById, CryptoCurrencyIdSchema } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import {
  getCryptoAssetsStore,
  setCryptoAssetsStore,
} from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { Operation } from "@ledgerhq/types-live";
import { CHAIN_ID } from "@ledgerhq/coin-evm/config";
import { isSeiAccountUnassociated } from "@ledgerhq/coin-evm/staking";
import { probeExplorerReadiness } from "../explorerProbe";
import evmBridge, {
  computeIntentType,
  getAccountReadiness,
  getAssetFromToken,
  getCurrencyRegionReadiness,
  getTokenFromAsset,
} from "./api";

jest.mock("@ledgerhq/coin-evm/staking", () => ({
  ...jest.requireActual("@ledgerhq/coin-evm/staking"),
  isSeiAccountUnassociated: jest.fn(),
}));

jest.mock("../explorerProbe", () => ({
  probeExplorerReadiness: jest.fn(),
}));

describe("evm bridge", () => {
  const adi = getCryptoCurrencyById("adi");
  const ethereum = getCryptoCurrencyById("ethereum");
  const sonic = getCryptoCurrencyById("sonic");
  const flare = getCryptoCurrencyById("flare");
  const seiEvm = getCryptoCurrencyById("sei_evm");

  beforeAll(() => {
    const mockStore: Parameters<typeof setCryptoAssetsStore>[0] = {
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: async (address: string, currencyId: string) => {
        const normalizedAddress = address.toLowerCase();

        if (
          normalizedAddress === "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48" &&
          currencyId === "ethereum"
        ) {
          return {
            type: "TokenCurrency",
            id: TokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin"),
            contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            parentCurrencyId: CryptoCurrencyIdSchema.parse("ethereum"),
            tokenType: "erc20",
            name: "USD Coin",
            ticker: "USDC",
            delisted: false,
            disableCountervalue: false,
            units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
          };
        }

        if (
          normalizedAddress === "0x29219dd400f2bf60e5a23d13be72b486d4038894" &&
          currencyId === "sonic"
        ) {
          return {
            type: "TokenCurrency",
            id: TokenCurrencyIdSchema.parse(
              "sonic/erc20/bridged_usdc_sonic_labs_0x29219dd400f2bf60e5a23d13be72b486d4038894",
            ),
            contractAddress: "0x29219dd400f2Bf60E5a23d13Be72B486D4038894",
            parentCurrencyId: CryptoCurrencyIdSchema.parse("sonic"),
            tokenType: "erc20",
            name: "Bridged USDC (Sonic Labs)",
            ticker: "USDC",
            delisted: false,
            disableCountervalue: false,
            units: [{ name: "Bridged USDC (Sonic Labs)", code: "USDC", magnitude: 6 }],
          };
        }

        return undefined;
      },
      getTokensSyncHash: async () => "",
    };

    setCryptoAssetsStore(mockStore);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("computes the token of a known asset", async () => {
    await expect(
      getTokenFromAsset(ethereum, {
        type: "erc20",
        assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      }),
    ).resolves.toMatchObject({
      id: "ethereum/erc20/usd__coin",
      contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      name: "USD Coin",
    });

    await expect(
      getTokenFromAsset(sonic, {
        type: "erc20",
        assetReference: "0x29219dd400f2bf60e5a23d13be72b486d4038894",
      }),
    ).resolves.toMatchObject({
      id: "sonic/erc20/bridged_usdc_sonic_labs_0x29219dd400f2bf60e5a23d13be72b486d4038894",
      contractAddress: "0x29219dd400f2Bf60E5a23d13Be72B486D4038894",
      name: "Bridged USDC (Sonic Labs)",
    });
  });

  it("does not compute the token of an unknown asset", async () => {
    const findTokenByAddressInCurrency = jest.spyOn(
      getCryptoAssetsStore(),
      "findTokenByAddressInCurrency",
    );

    await expect(
      getTokenFromAsset(ethereum, {
        type: "token",
        assetReference: "unknown-reference",
      }),
    ).resolves.toBeUndefined();

    expect(findTokenByAddressInCurrency).toHaveBeenCalledWith("unknown-reference", "ethereum");
  });

  it("computes the asset of an EVM token", () => {
    const token: TokenCurrency = {
      type: "TokenCurrency",
      id: TokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin"),
      parentCurrencyId: CryptoCurrencyIdSchema.parse("ethereum"),
      tokenType: "erc20",
      contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      name: "USD Coin",
      ticker: "USDC",
      delisted: false,
      disableCountervalue: false,
      units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
    };

    expect(getAssetFromToken(ethereum, token, "owner")).toEqual({
      assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      assetOwner: "owner",
      type: "erc20",
    });
  });

  it("normalizes checksum when computing an EVM asset", () => {
    const token: TokenCurrency = {
      type: "TokenCurrency",
      id: TokenCurrencyIdSchema.parse("flare/erc20/fxrp"),
      parentCurrencyId: CryptoCurrencyIdSchema.parse("flare"),
      tokenType: "erc20",
      contractAddress: "0xad552a648c74d49e10027ab8a618a3ad4901c5be",
      name: "FXRP",
      ticker: "FXRP",
      delisted: false,
      disableCountervalue: false,
      units: [{ name: "FXRP", code: "FXRP", magnitude: 6 }],
    };

    expect(getAssetFromToken(flare, token, "owner")).toEqual({
      assetReference: "0xAd552A648C74D49E10027AB8a618A3ad4901c5bE",
      assetOwner: "owner",
      type: "erc20",
    });
  });

  it("throws if token parent currency does not match", () => {
    const token: TokenCurrency = {
      type: "TokenCurrency",
      id: TokenCurrencyIdSchema.parse("usdc_on_ethereum"),
      parentCurrencyId: CryptoCurrencyIdSchema.parse("ethereum"),
      tokenType: "erc20",
      contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      name: "USD Coin",
      ticker: "USDC",
      delisted: false,
      disableCountervalue: false,
      units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
    };

    expect(() => getAssetFromToken(sonic, token, "owner")).toThrow(
      "'usdc_on_ethereum' is not a valid token for 'sonic'",
    );
  });

  describe("computeIntentType", () => {
    it.each([
      ["send-eip1559", "a 'send-eip1559' mode", { mode: "send-eip1559" }],
      ["send-eip1559", "a 'send' mode and '2' type", { mode: "send", type: 2 }],
      ["send-legacy", "a 'send-legacy' mode", { mode: "send-legacy" }],
      ["send-legacy", "a 'send' mode and '0' type", { mode: "send", type: 0 }],
      ["send-legacy", "a 'send' mode no type", { mode: "send" }],
      ["staking-eip1559", "a 'delegate' mode and '2' type", { mode: "delegate", type: 2 }],
      ["staking-eip1559", "a 'redelegate' mode and '2' type", { mode: "redelegate", type: 2 }],
      ["staking-eip1559", "a 'undelegate' mode and '2' type", { mode: "undelegate", type: 2 }],
      ["staking-eip1559", "a 'claimReward' mode and '2' type", { mode: "claimReward", type: 2 }],
      ["staking-legacy", "a 'delegate' mode", { mode: "delegate" }],
      ["staking-legacy", "a 'redelegate' mode", { mode: "redelegate" }],
      ["staking-legacy", "a 'undelegate' mode", { mode: "undelegate" }],
      ["staking-legacy", "a 'claimReward' mode", { mode: "claimReward" }],
    ])("detects a '%s' type from %s", (expectedType, _s, transaction) => {
      expect(computeIntentType(transaction)).toEqual(expectedType);
    });

    it("throws on unsupported transaction mode", () => {
      expect(() => computeIntentType({ mode: undefined })).toThrow(
        "Unsupported transaction mode: undefined",
      );
      expect(() => computeIntentType({ mode: "any" })).toThrow(
        "Unsupported transaction mode: 'any'",
      );
    });
  });

  describe("getBalanceOptions", () => {
    let bridgeApi: BridgeApi;

    beforeAll(() => {
      bridgeApi = evmBridge(ethereum);
    });

    it("should return a defined BalanceOptions", () => {
      expect(bridgeApi.balanceOptions).toBeDefined();

      const result = bridgeApi.balanceOptions;
      expect(result).toEqual({
        includeAssets: expect.any(Function),
      });
    });

    it("should accept supported tokens from includeAssets", async () => {
      const supportedAsset = {
        type: "erc20",
        assetReference: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
      };

      expect(bridgeApi.balanceOptions).toBeDefined();
      const balanceOptions = bridgeApi.balanceOptions;

      expect(await balanceOptions!.includeAssets!(supportedAsset)).toEqual(true);
    });

    it("should reject unsupported tokens from includeAssets", async () => {
      const unsupportedAsset = {
        type: "erc20",
        assetReference: "0x66c4371aE8FFeD2ec1c2EBbbcCfb7E494181E1E3",
      };

      const balanceOptions = bridgeApi.balanceOptions;
      expect(await balanceOptions!.includeAssets!(unsupportedAsset)).toEqual(false);
    });

    it("should not filter native asset from includeAssets", async () => {
      const findTokenByAddressInCurrencySpy = jest.spyOn(
        getCryptoAssetsStore(),
        "findTokenByAddressInCurrency",
      );

      const nativeAsset = {
        type: "native",
        name: "ethereum",
      };

      const balanceOptions = bridgeApi.balanceOptions;
      expect(await balanceOptions!.includeAssets!(nativeAsset)).toEqual(true);

      expect(findTokenByAddressInCurrencySpy).not.toHaveBeenCalled();
    });
  });

  describe("bridge surface", () => {
    it("always exposes validateTransaction", () => {
      expect(evmBridge(ethereum).validateTransaction).toEqual(expect.any(Function));
    });

    it("lets validateIntent report a refused fee estimation", () => {
      expect(evmBridge(ethereum).validatesRefusedEstimation).toBe(true);
    });

    describe("getDelegatedAmount: coin-evm's Stake.amount includes the pending rewards", () => {
      const stake = {
        address: "0xabc",
        asset: { type: "native" as const },
        uid: "uid",
        actions: [],
        amount: 1042n,
        amountDeposited: 1000n,
        amountRewarded: 42n,
      };

      it.each(["active", "activating"] as const)(
        "counts the deposit alone for a %s stake, its rewards being reported apart",
        state => {
          expect(evmBridge(ethereum).getDelegatedAmount?.({ ...stake, state })).toBe(1000n);
        },
      );

      it.each(["inactive", "deactivating", "withdrawable"] as const)(
        "keeps the rewards in the amount of a %s stake, which reports none apart",
        state => {
          expect(evmBridge(ethereum).getDelegatedAmount?.({ ...stake, state })).toBe(1042n);
        },
      );

      it("falls back to the amount without amountDeposited", () => {
        const { amountDeposited: _amountDeposited, ...withoutDeposit } = stake;

        expect(
          evmBridge(ethereum).getDelegatedAmount?.({ ...withoutDeposit, state: "active" }),
        ).toBe(1042n);
      });
    });

    it("exposes stakingSupported only for staking-configured currencies", () => {
      // The staking registry is keyed on the chain id, read from the currency config.
      LiveConfig.setConfig({
        config_currency_ethereum: { type: "object", default: { chainId: CHAIN_ID.ETHEREUM } },
        config_currency_sei_evm: { type: "object", default: { chainId: CHAIN_ID.SEI_EVM } },
      } as never);
      expect(evmBridge(ethereum)).not.toHaveProperty("stakingSupported");
      expect(evmBridge(seiEvm).stakingSupported).toBe(true);
    });

    it("exposes refreshOperations only for explorer-less chains", () => {
      // The bridge gates refreshOperations on `getCurrencyConfiguration` (the live-common
      // LiveConfig source), read at bridge-assembly time — not on coin-evm's setCoinConfig.
      LiveConfig.setConfig({
        config_currency_ethereum: { type: "object", default: { explorer: { type: "ledger" } } },
      } as never);
      expect(evmBridge(ethereum)).not.toHaveProperty("refreshOperations");

      LiveConfig.setConfig({
        config_currency_ethereum: { type: "object", default: { explorer: { type: "none" } } },
      } as never);
      expect(evmBridge(ethereum).refreshOperations).toEqual(expect.any(Function));
    });

    it("excludes fees paid by others and declares a syncVersion only for networks that collect their fee in a contract", () => {
      LiveConfig.setConfig({
        config_currency_ethereum: {
          type: "object",
          default: { feeCollectorContracts: ["0x0000000000000000000000000000000000008001"] },
        },
      } as never);
      expect(evmBridge(ethereum)).toMatchObject({
        syncVersion: "1",
        excludesFeesPaidByOthers: true,
      });

      LiveConfig.setConfig({
        config_currency_ethereum: { type: "object", default: { feeCollectorContracts: [] } },
      } as never);
      expect(evmBridge(ethereum)).not.toHaveProperty("syncVersion");
      expect(evmBridge(ethereum)).not.toHaveProperty("excludesFeesPaidByOthers");
    });

    it("exposes getAccountReadiness only for sei_evm and adi", () => {
      LiveConfig.setConfig({
        config_currency_ethereum: { type: "object", default: { chainId: CHAIN_ID.ETHEREUM } },
        config_currency_sei_evm: { type: "object", default: { chainId: CHAIN_ID.SEI_EVM } },
        config_currency_adi: { type: "object", default: { chainId: CHAIN_ID.ADI } },
      } as never);
      expect(evmBridge(ethereum)).not.toHaveProperty("getAccountReadiness");
      expect(evmBridge(seiEvm).getAccountReadiness).toEqual(expect.any(Function));
      expect(evmBridge(adi).getAccountReadiness).toEqual(expect.any(Function));
    });

    it("sets skipsReadsWhenRestricted for adi only", () => {
      LiveConfig.setConfig({
        config_currency_ethereum: { type: "object", default: { chainId: CHAIN_ID.ETHEREUM } },
        config_currency_sei_evm: { type: "object", default: { chainId: CHAIN_ID.SEI_EVM } },
        config_currency_adi: { type: "object", default: { chainId: CHAIN_ID.ADI } },
      } as never);
      expect(evmBridge(adi).skipsReadsWhenRestricted).toBe(true);
      expect(evmBridge(seiEvm)).not.toHaveProperty("skipsReadsWhenRestricted");
      expect(evmBridge(ethereum)).not.toHaveProperty("skipsReadsWhenRestricted");
    });
  });

  describe("refreshOperations", () => {
    const rpcUri = "https://evm-rpc.test";
    const txHash = "0x" + "ab".repeat(32);
    const blockHash = "0x" + "cd".repeat(32);
    const sender = "0x66c4371aE8FFeD2ec1c2EBbbcCfb7E494181E1E3";
    const recipient = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
    const blockHeight = 100;
    const server = setupServer();

    const rpcTransaction = (nonce: number | undefined) => ({
      hash: txHash,
      blockHash,
      blockNumber: "0x64",
      transactionIndex: "0x0",
      type: "0x0",
      from: sender,
      to: recipient,
      gas: "0x5208",
      gasPrice: "0x1",
      input: "0x",
      value: "0x0",
      chainId: "0x1",
      v: "0x25",
      r: "0x" + "11".repeat(32),
      s: "0x" + "22".repeat(32),
      ...(nonce === undefined ? {} : { nonce: "0x" + nonce.toString(16) }),
    });

    const rpcReceipt = {
      transactionHash: txHash,
      blockHash,
      blockNumber: "0x64",
      transactionIndex: "0x0",
      from: sender,
      to: recipient,
      gasUsed: "0x5208",
      cumulativeGasUsed: "0x5208",
      effectiveGasPrice: "0x1",
      status: "0x1",
      type: "0x0",
      logs: [],
      logsBloom: "0x" + "00".repeat(256),
      contractAddress: null,
    };

    const rpcBlock = {
      hash: blockHash,
      parentHash: "0x" + "ef".repeat(32),
      number: "0x64",
      timestamp: "0x6553f100",
      nonce: "0x0000000000000000",
      difficulty: "0x0",
      gasLimit: "0x1c9c380",
      gasUsed: "0x5208",
      miner: recipient,
      extraData: "0x",
      baseFeePerGas: "0x1",
      transactions: [txHash],
    };

    const serveNodeWithNonce = (nonce: number | undefined) => {
      const results: Record<string, unknown> = {
        eth_chainId: "0x1",
        eth_getTransactionByHash: rpcTransaction(nonce),
        eth_getTransactionReceipt: rpcReceipt,
        eth_getBlockByNumber: rpcBlock,
      };
      const answer = ({ id, method }: { id: number; method: string }) =>
        method in results
          ? { jsonrpc: "2.0", id, result: results[method] }
          : { jsonrpc: "2.0", id, error: { code: -32601, message: `Unexpected ${method}` } };

      server.use(
        http.post(rpcUri, async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json(Array.isArray(body) ? body.map(answer) : answer(body as never));
        }),
      );
    };

    const operationWithSequence = (transactionSequenceNumber?: BigNumber): Operation => {
      const base = {
        hash: txHash,
        type: "OUT" as const,
        value: new BigNumber(0),
        fee: new BigNumber(0),
        senders: [sender],
        recipients: [recipient],
        blockHash: null,
        blockHeight: null,
        accountId: "js:2:ethereum:0x66c4371aE8FFeD2ec1c2EBbbcCfb7E494181E1E3:",
        date: new Date(0),
        extra: {},
        transactionSequenceNumber,
      };
      return {
        ...base,
        id: "parent-op",
        subOperations: [{ ...base, id: "sub-op", type: "FEES" as const }],
      };
    };

    const refreshSequences = async (existing?: BigNumber) => {
      const [refreshed, ...rest] = await evmBridge(ethereum).refreshOperations!([
        operationWithSequence(existing),
      ]);
      expect(rest).toHaveLength(0);
      expect(refreshed).toMatchObject({ blockHeight, blockHash });
      return {
        parent: refreshed.transactionSequenceNumber?.toFixed(),
        subOperations: refreshed.subOperations?.map(op => op.transactionSequenceNumber?.toFixed()),
      };
    };

    beforeAll(() => server.listen({ onUnhandledRequest: "error" }));

    beforeEach(() => {
      LiveConfig.setConfig({
        config_currency_ethereum: {
          type: "object",
          default: {
            chainId: CHAIN_ID.ETHEREUM,
            node: { type: "external", uri: rpcUri },
            explorer: { type: "none" },
          },
        },
      } as never);
    });

    afterEach(() => server.resetHandlers());

    afterAll(() => server.close());

    it("should keep the existing sequence when the node returns no nonce", async () => {
      serveNodeWithNonce(undefined);

      await expect(refreshSequences(new BigNumber(7))).resolves.toEqual({
        parent: "7",
        subOperations: ["7"],
      });
    });

    it("should leave the sequence unset when the node returns no nonce and none is known", async () => {
      serveNodeWithNonce(undefined);

      await expect(refreshSequences()).resolves.toEqual({
        parent: undefined,
        subOperations: [undefined],
      });
    });

    it.each([42, 0])("should use the node nonce %i over the existing sequence", async nonce => {
      serveNodeWithNonce(nonce);

      await expect(refreshSequences(new BigNumber(7))).resolves.toEqual({
        parent: String(nonce),
        subOperations: [String(nonce)],
      });
    });
  });

  describe("getAccountReadiness", () => {
    const address = "0x66c4371aE8FFeD2ec1c2EBbbcCfb7E494181E1E3";

    beforeEach(() => {
      LiveConfig.setConfig({
        config_currency_ethereum: { type: "object", default: { chainId: CHAIN_ID.ETHEREUM } },
        config_currency_sei_evm: { type: "object", default: { chainId: CHAIN_ID.SEI_EVM } },
        config_currency_adi: { type: "object", default: { chainId: CHAIN_ID.ADI } },
      } as never);
    });

    it("is ready when the sei account is associated", async () => {
      jest.mocked(isSeiAccountUnassociated).mockResolvedValueOnce(false);
      await expect(getAccountReadiness(seiEvm, address)).resolves.toEqual({ ready: true });
    });

    it("is not ready with reason 'activationRequired' when the sei account is unassociated", async () => {
      jest.mocked(isSeiAccountUnassociated).mockResolvedValueOnce(true);
      await expect(getAccountReadiness(seiEvm, address)).resolves.toEqual({
        ready: false,
        reason: "activationRequired",
      });
    });

    it("is ready for a currency without a registered readiness", async () => {
      jest.mocked(isSeiAccountUnassociated).mockClear();

      await expect(getAccountReadiness(ethereum, address)).resolves.toEqual({ ready: true });
      expect(isSeiAccountUnassociated).not.toHaveBeenCalled();
    });

    it("returns the explorer probe result for adi and ignores the address", async () => {
      const probed = { ready: false, reason: "geoRestricted" };
      jest.mocked(isSeiAccountUnassociated).mockClear();
      jest.mocked(probeExplorerReadiness).mockResolvedValueOnce(probed);

      await expect(getAccountReadiness(adi, address)).resolves.toBe(probed);
      expect(probeExplorerReadiness).toHaveBeenCalledWith(adi);
      expect(isSeiAccountUnassociated).not.toHaveBeenCalled();
    });

    it("rejects for adi when the explorer probe throws", async () => {
      jest.mocked(probeExplorerReadiness).mockRejectedValueOnce(new Error("explorer down"));

      await expect(getAccountReadiness(adi, address)).rejects.toThrow("explorer down");
    });

    it("registers the region probe for adi only", () => {
      expect(getCurrencyRegionReadiness(adi.id)).toBe(probeExplorerReadiness);
      expect(getCurrencyRegionReadiness(seiEvm.id)).toBeUndefined();
      expect(getCurrencyRegionReadiness(ethereum.id)).toBeUndefined();
    });

    it("exposes the region probe on the bridge for adi only", () => {
      expect(evmBridge(adi).getCurrencyRegionReadiness).toBe(probeExplorerReadiness);
      expect(evmBridge(seiEvm)).not.toHaveProperty("getCurrencyRegionReadiness");
      expect(evmBridge(ethereum)).not.toHaveProperty("getCurrencyRegionReadiness");
    });
  });
});
