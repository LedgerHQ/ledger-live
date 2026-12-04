import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getAssetTagI18nKey } from "../getAssetTagI18nKey";
import {
  XRP_ACCOUNT,
  XRP_IOU_TOKEN_ACCOUNT,
  makeFrozenTokenAccount,
} from "~/families/xrp/__mocks__/account.mock";

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: jest.fn(),
}));

describe("getAssetTagI18nKey", () => {
  beforeEach(() => {
    jest.mocked(getXrpEnabledTokenStandards).mockReturnValue(["iou", "mpt"]);
  });

  it("tags a frozen XRPL token as frozen", () => {
    expect(getAssetTagI18nKey(makeFrozenTokenAccount(XRP_IOU_TOKEN_ACCOUNT), XRP_ACCOUNT)).toBe(
      "xrp.manageAssets.frozenTag",
    );
  });

  it("leaves an unfrozen XRPL token untagged", () => {
    expect(getAssetTagI18nKey(XRP_IOU_TOKEN_ACCOUNT, XRP_ACCOUNT)).toBeUndefined();
  });

  it("leaves an account of a family without the slot untagged", () => {
    const bitcoinAccount = genAccount("btc", { currency: getCryptoCurrencyById("bitcoin") });

    expect(getAssetTagI18nKey(bitcoinAccount, null)).toBeUndefined();
  });
});
