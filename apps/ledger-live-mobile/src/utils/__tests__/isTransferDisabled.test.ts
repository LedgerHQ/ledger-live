import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import perFamilyIsTransferDisabled from "~/generated/isTransferDisabled";
import { isTransferDisabled } from "../isTransferDisabled";

jest.mock("~/generated/isTransferDisabled", () => ({
  __esModule: true,
  default: { xrp: jest.fn() },
}));

const xrpSlot = jest.mocked(perFamilyIsTransferDisabled.xrp);
const xrpAccount = genAccount("is-transfer-disabled-xrp", {
  currency: getCryptoCurrencyById("ripple"),
});

describe("isTransferDisabled", () => {
  beforeEach(() => {
    xrpSlot.mockReturnValue(true);
  });

  it("asks the family of the parent account about a token account", () => {
    const tokenAccount = genTokenAccount(0, xrpAccount, usdcToken);

    expect(isTransferDisabled(tokenAccount, xrpAccount)).toBe(true);
    expect(xrpSlot).toHaveBeenCalledTimes(1);
    expect(xrpSlot).toHaveBeenCalledWith(tokenAccount, xrpAccount);
  });

  it("asks the family of a main account", () => {
    expect(isTransferDisabled(xrpAccount, null)).toBe(true);
  });

  it("keeps an account of a family without the slot transferable", () => {
    const bitcoinAccount = genAccount("btc", { currency: getCryptoCurrencyById("bitcoin") });

    expect(isTransferDisabled(bitcoinAccount, null)).toBe(false);
  });
});
