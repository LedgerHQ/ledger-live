import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import perFamilyGetAssetTagI18nKey from "~/generated/getAssetTagI18nKey";
import perFamilyIsTransferDisabled from "~/generated/isTransferDisabled";
import { getAssetTagI18nKey, isTransferDisabled } from "../familyAccountSlots";

jest.mock("~/generated/isTransferDisabled", () => ({
  __esModule: true,
  default: { xrp: jest.fn() },
}));

jest.mock("~/generated/getAssetTagI18nKey", () => ({
  __esModule: true,
  default: { xrp: jest.fn() },
}));

const xrpAccount = genAccount("family-account-slots-xrp", {
  currency: getCryptoCurrencyById("ripple"),
});
const bitcoinAccount = genAccount("btc", { currency: getCryptoCurrencyById("bitcoin") });
const tokenAccount = genTokenAccount(0, xrpAccount, usdcToken);

describe("isTransferDisabled", () => {
  const xrpSlot = jest.mocked(perFamilyIsTransferDisabled.xrp);

  beforeEach(() => {
    xrpSlot.mockReturnValue(true);
  });

  it("asks the family of the parent account about a token account", () => {
    expect(isTransferDisabled(tokenAccount, xrpAccount)).toBe(true);
    expect(xrpSlot).toHaveBeenCalledTimes(1);
    expect(xrpSlot).toHaveBeenCalledWith(tokenAccount, xrpAccount);
  });

  it("asks the family of a main account", () => {
    expect(isTransferDisabled(xrpAccount, null)).toBe(true);
  });

  it("keeps an account of a family without the slot transferable", () => {
    expect(isTransferDisabled(bitcoinAccount, null)).toBe(false);
  });
});

describe("getAssetTagI18nKey", () => {
  const xrpSlot = jest.mocked(perFamilyGetAssetTagI18nKey.xrp);

  beforeEach(() => {
    xrpSlot.mockReturnValue("family.tag");
  });

  it("asks the family of the parent account about a token account", () => {
    expect(getAssetTagI18nKey(tokenAccount, xrpAccount)).toBe("family.tag");
    expect(xrpSlot).toHaveBeenCalledTimes(1);
    expect(xrpSlot).toHaveBeenCalledWith(tokenAccount, xrpAccount);
  });

  it("leaves an account of a family without the slot untagged", () => {
    expect(getAssetTagI18nKey(bitcoinAccount, null)).toBeUndefined();
  });
});
