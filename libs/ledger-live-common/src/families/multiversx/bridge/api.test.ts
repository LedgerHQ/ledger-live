/* eslint-disable @typescript-eslint/consistent-type-assertions */
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { CryptoAssetsStore } from "@ledgerhq/types-live";
import { esdtToken } from "../__mocks__/esdt.mock";
import multiversxBridge, {
  getAssetFromToken,
  getTokenFromAsset,
  computeIntentType,
  getDeviceSignOptions,
  describeOptimisticOperation,
} from "./api";

jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore");

const multiversx = getCryptoCurrencyById("elrond");

describe("multiversx bridge", () => {
  describe("computeIntentType", () => {
    it.each([
      [{ mode: "send" }, "send"],
      [{}, "send"],
      [{ mode: undefined }, "send"],
      [{ mode: "delegate" }, "delegate"],
      [{ mode: "unDelegate" }, "unDelegate"],
      [{ mode: "claimRewards" }, "claimRewards"],
      [{ mode: "withdraw" }, "withdraw"],
      [{ mode: "reDelegateRewards" }, "reDelegateRewards"],
    ])("maps %o to %s", (transaction, expected) => {
      expect(computeIntentType(transaction)).toBe(expected);
    });

    it("throws for an unsupported mode", () => {
      expect(() => computeIntentType({ mode: "swap" })).toThrow(
        "Unsupported MultiversX transaction mode: swap",
      );
    });
  });

  describe("getTokenFromAsset", () => {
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

    it("returns undefined when asset type is native", async () => {
      const asset: AssetInfo = { type: "native" };

      const result = await getTokenFromAsset(multiversx, asset);

      expect(result).toBeUndefined();
      expect(mockFindTokenByAddressInCurrency).not.toHaveBeenCalled();
    });

    it("returns undefined when asset has no assetReference", async () => {
      const asset = { type: "esdt" } as AssetInfo;

      const result = await getTokenFromAsset(multiversx, asset);

      expect(result).toBeUndefined();
      expect(mockFindTokenByAddressInCurrency).not.toHaveBeenCalled();
    });

    it("calls findTokenByAddressInCurrency with ESDT SC + identifier", async () => {
      mockFindTokenByAddressInCurrency.mockResolvedValue(esdtToken);
      const asset: AssetInfo = {
        type: "esdt",
        assetReference: "USDC-c76f1f",
        assetOwner: "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
      };

      const result = await getTokenFromAsset(multiversx, asset);

      expect(mockFindTokenByAddressInCurrency).toHaveBeenCalledWith(
        "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
        multiversx.id,
        "USDC-c76f1f",
      );
      expect(result).toBe(esdtToken);
    });

    it("returns undefined when token is not found", async () => {
      mockFindTokenByAddressInCurrency.mockResolvedValue(undefined);
      const asset: AssetInfo = {
        type: "esdt",
        assetReference: "UNKNOWN-000000",
        assetOwner: "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
      };

      const result = await getTokenFromAsset(multiversx, asset);

      expect(result).toBeUndefined();
    });
  });

  describe("getAssetFromToken", () => {
    it("returns correct AssetInfo with all fields mapped properly", () => {
      const result = getAssetFromToken(esdtToken);

      expect(result).toEqual({
        type: "esdt",
        assetReference: "USDC-c76f1f",
        assetOwner: "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
      });
    });

    it("uses token.tokenType for type", () => {
      const result = getAssetFromToken(esdtToken);

      expect(result?.type).toBe(esdtToken.tokenType);
    });

    it("uses ESDT system SC as assetOwner", () => {
      const result = getAssetFromToken(esdtToken);

      expect(result).toHaveProperty(
        "assetOwner",
        "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
      );
    });

    it("returns undefined when tokenIdentifier is missing", () => {
      const token = { ...esdtToken, tokenIdentifier: undefined } as unknown as TokenCurrency;

      expect(getAssetFromToken(token)).toBeUndefined();
    });
  });

  describe("getDeviceSignOptions", () => {
    const account = { subAccounts: [{ id: "sub-1", token: esdtToken }] };

    it("passes the token for a sub-account send, which app-multiversx clear-signs with", () => {
      expect(getDeviceSignOptions({ subAccountId: "sub-1" }, account as never)).toEqual({
        token: esdtToken,
      });
    });

    it.each([
      ["a main-account send", {}],
      ["a sub-account the sync has not produced yet", { subAccountId: "sub-unknown" }],
    ])("supplies nothing for %s", (_case, transaction) => {
      expect(getDeviceSignOptions(transaction, account as never)).toBeUndefined();
    });
  });

  describe("describeOptimisticOperation", () => {
    it.each([
      ["unDelegate", "UNDELEGATE"],
      ["claimRewards", "REWARD"],
      ["reDelegateRewards", "DELEGATE"],
    ])("keeps %s as %s and locks no amount", (mode, type) => {
      const described = describeOptimisticOperation(mode);

      expect(described?.type).toBe(type);
      expect(described?.value?.isZero()).toBe(true);
    });

    it.each(["send", "delegate", "withdraw"])("keeps the generic row for %s", mode => {
      expect(describeOptimisticOperation(mode)).toBeUndefined();
    });
  });

  it("lets validateIntent report a refused fee estimation", () => {
    expect(multiversxBridge(multiversx).validatesRefusedEstimation).toBe(true);
  });
});
