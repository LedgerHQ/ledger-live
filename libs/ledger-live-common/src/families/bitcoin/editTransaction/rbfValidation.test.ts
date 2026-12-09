import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { BitcoinCoinConfig } from "@ledgerhq/coin-bitcoin/config";
import { getOriginalTxFeeContext } from "@ledgerhq/coin-bitcoin/rbfFees";
import { getBoundWalletAccount } from "../coinConfig";
import { getOriginalTxFeeRateSatVb } from "./rbfValidation";

jest.mock("../coinConfig", () => ({
  getBoundWalletAccount: jest.fn(),
}));

jest.mock("@ledgerhq/coin-bitcoin/rbfFees", () => ({
  ...jest.requireActual("@ledgerhq/coin-bitcoin/rbfFees"),
  getOriginalTxFeeContext: jest.fn(),
}));

const mockedGetBoundWalletAccount = getBoundWalletAccount as jest.Mock;
const mockedGetOriginalTxFeeContext = getOriginalTxFeeContext as jest.Mock;

const walletAccount = { xpub: { explorer: {} } } as any;
const config: BitcoinCoinConfig = {
  status: { type: "active" },
  name: "Bitcoin",
  unit: { name: "bitcoin", code: "BTC", magnitude: 8 },
  explorer: { url: "https://explorer.test.invalid" },
};

describe("rbfValidation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetBoundWalletAccount.mockReturnValue({ config, walletAccount });
  });

  describe("getOriginalTxFeeRateSatVb", () => {
    it("returns the original tx fee rate from the fee context", async () => {
      mockedGetOriginalTxFeeContext.mockResolvedValue({
        oldFeeRateSatVb: new BigNumber(10),
      });

      const result = await getOriginalTxFeeRateSatVb({} as Account, "orig-txid");

      expect(result?.toNumber()).toBe(10);
      expect(mockedGetOriginalTxFeeContext).toHaveBeenCalledWith(
        config,
        walletAccount,
        "orig-txid",
        { withDescendants: false },
      );
    });

    it("returns null when there is no fee context", async () => {
      mockedGetOriginalTxFeeContext.mockResolvedValue(null);

      const result = await getOriginalTxFeeRateSatVb({} as Account, "orig-txid");

      expect(result).toBeNull();
    });

    it("returns null when resolving the fee context throws", async () => {
      mockedGetOriginalTxFeeContext.mockRejectedValue(new Error("network error"));

      const result = await getOriginalTxFeeRateSatVb({} as Account, "orig-txid");

      expect(result).toBeNull();
    });
  });
});
