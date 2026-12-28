/* eslint-disable @typescript-eslint/consistent-type-assertions */
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { CryptoAssetsStore } from "@ledgerhq/types-live";
import filecoinBridge, { getAssetFromToken, getTokenFromAsset } from "./api";

jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore");

const OWNER = "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za";
const CONTRACT = "0x2421db204968a367cc2c866cd057fa754cb84edf";

const mockToken = {
  id: `filecoin/erc20/usdfc`,
  tokenType: "erc20",
  contractAddress: "0x2421DB204968A367CC2C866CD057FA754CB84EDF",
  name: "USDFC",
  units: [{ name: "USDFC", code: "USDFC", magnitude: 18 }],
} as unknown as TokenCurrency;

// The asset the coin module reports on balances and operations for this token and account.
const MODULE_ASSET: AssetInfo = {
  type: "erc20",
  assetReference: CONTRACT,
  assetOwner: OWNER,
};

const filecoin = getCryptoCurrencyById("filecoin");

describe("filecoin bridge", () => {
  const mockFindTokenByAddressInCurrency = jest.fn() as jest.MockedFunction<
    CryptoAssetsStore["findTokenByAddressInCurrency"]
  >;

  (
    jest.requireMock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore") as {
      getCryptoAssetsStore: jest.Mock;
    }
  ).getCryptoAssetsStore.mockReturnValue({
    findTokenByAddressInCurrency: mockFindTokenByAddressInCurrency,
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("forwards the confirmed fee parameters to craftTransaction", () => {
    expect(filecoinBridge(filecoin).forwardsFeeParametersToCraft).toBe(true);
  });

  describe("getTokenFromAsset", () => {
    it("resolves the token of a known contract", async () => {
      mockFindTokenByAddressInCurrency.mockResolvedValue(mockToken);

      const result = await getTokenFromAsset(filecoin, MODULE_ASSET);

      expect(result).toBe(mockToken);
      expect(mockFindTokenByAddressInCurrency).toHaveBeenCalledWith(CONTRACT, filecoin.id);
    });

    it("returns undefined for an unknown contract", async () => {
      mockFindTokenByAddressInCurrency.mockResolvedValue(undefined);

      await expect(getTokenFromAsset(filecoin, MODULE_ASSET)).resolves.toBeUndefined();
    });

    it("returns undefined for a native asset without looking it up", async () => {
      await expect(getTokenFromAsset(filecoin, { type: "native" })).resolves.toBeUndefined();
      expect(mockFindTokenByAddressInCurrency).not.toHaveBeenCalled();
    });

    it("returns undefined when the reference is missing or empty", async () => {
      await expect(getTokenFromAsset(filecoin, { type: "erc20" })).resolves.toBeUndefined();
      await expect(
        getTokenFromAsset(filecoin, { type: "erc20", assetReference: "" }),
      ).resolves.toBeUndefined();
      expect(mockFindTokenByAddressInCurrency).not.toHaveBeenCalled();
    });
  });

  describe("getAssetFromToken", () => {
    it("builds the asset the coin module reports, with a lowercase reference", () => {
      expect(getAssetFromToken(mockToken, OWNER)).toEqual(MODULE_ASSET);
    });
  });

  describe("bridge api", () => {
    it("declares the token mapping only", () => {
      const api = filecoinBridge(filecoin);

      expect(api.getTokenFromAsset).toBeDefined();
      expect(api.getAssetFromToken).toBeDefined();
      expect(api.balanceOptions).toBeUndefined();
      expect(api.balanceListsEveryToken).toBeUndefined();
    });
  });
});
