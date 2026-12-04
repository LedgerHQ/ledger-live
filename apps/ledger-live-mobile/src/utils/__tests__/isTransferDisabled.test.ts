import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { isTransferDisabled } from "../isTransferDisabled";
import {
  XRP_ACCOUNT,
  XRP_IOU_TOKEN_ACCOUNT,
  makeFrozenTokenAccount,
} from "~/families/xrp/__mocks__/account.mock";

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: jest.fn(),
}));

describe("isTransferDisabled", () => {
  beforeEach(() => {
    jest.mocked(getXrpEnabledTokenStandards).mockReturnValue(["iou", "mpt"]);
  });

  it("disables transfers of a frozen XRPL token", () => {
    expect(isTransferDisabled(makeFrozenTokenAccount(XRP_IOU_TOKEN_ACCOUNT), XRP_ACCOUNT)).toBe(
      true,
    );
  });

  it("keeps an unfrozen XRPL token transferable", () => {
    expect(isTransferDisabled(XRP_IOU_TOKEN_ACCOUNT, XRP_ACCOUNT)).toBe(false);
  });

  it("keeps the XRP account transferable", () => {
    expect(isTransferDisabled(XRP_ACCOUNT, null)).toBe(false);
  });

  it("keeps an account of a family without the slot transferable", () => {
    const bitcoinAccount = genAccount("btc", { currency: getCryptoCurrencyById("bitcoin") });

    expect(isTransferDisabled(bitcoinAccount, null)).toBe(false);
  });
});
