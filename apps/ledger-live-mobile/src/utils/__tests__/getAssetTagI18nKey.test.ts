import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import perFamilyGetAssetTagI18nKey from "~/generated/getAssetTagI18nKey";
import { getAssetTagI18nKey } from "../getAssetTagI18nKey";

jest.mock("~/generated/getAssetTagI18nKey", () => ({
  __esModule: true,
  default: { xrp: jest.fn() },
}));

const xrpSlot = jest.mocked(perFamilyGetAssetTagI18nKey.xrp);
const xrpAccount = genAccount("asset-tag-xrp", { currency: getCryptoCurrencyById("ripple") });

describe("getAssetTagI18nKey", () => {
  beforeEach(() => {
    xrpSlot.mockReturnValue("family.tag");
  });

  it("asks the family of the parent account about a token account", () => {
    const tokenAccount = genTokenAccount(0, xrpAccount, usdcToken);

    expect(getAssetTagI18nKey(tokenAccount, xrpAccount)).toBe("family.tag");
    expect(xrpSlot).toHaveBeenCalledTimes(1);
    expect(xrpSlot).toHaveBeenCalledWith(tokenAccount, xrpAccount);
  });

  it("leaves an account of a family without the slot untagged", () => {
    const bitcoinAccount = genAccount("btc", { currency: getCryptoCurrencyById("bitcoin") });

    expect(getAssetTagI18nKey(bitcoinAccount, null)).toBeUndefined();
  });
});
