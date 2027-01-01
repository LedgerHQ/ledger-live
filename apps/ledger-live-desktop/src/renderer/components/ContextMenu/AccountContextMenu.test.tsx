import React from "react";
import type { XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import BigNumber from "bignumber.js";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { fireEvent, render, screen, withFlagOverrides } from "tests/testSetup";
import CustomLiveAppProvider from "tests/CustomLiveAppProvider";
import { importLLDCoinFamily } from "~/renderer/families";
import { XRP_ACCOUNT, makeXrpTokenAccount } from "~/renderer/families/xrp/__mocks__/account.mock";
import AccountContextMenu from "./AccountContextMenu";

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: () => ["iou", "mpt"],
}));

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

const openTokenMenu = async (token: XrpTokenAccount) => {
  render(
    <AccountContextMenu account={token} parentAccount={XRP_ACCOUNT}>
      <div>token row</div>
    </AccountContextMenu>,
  );
  fireEvent.contextMenu(await screen.findByText("token row"));
  await screen.findByText("Hide token");
};

beforeAll(async () => {
  await importLLDCoinFamily("xrp");
  await importLLDCoinFamily("solana");
});

describe("AccountContextMenu", () => {
  it("leaves Send and Receive out for a frozen XRP token", async () => {
    await openTokenMenu(makeXrpTokenAccount({ isLocked: true }));

    expect(screen.queryByText("Send")).not.toBeInTheDocument();
    expect(screen.queryByText("Receive")).not.toBeInTheDocument();
  });

  it("offers Send and Receive for an unfrozen XRP token", async () => {
    await openTokenMenu(makeXrpTokenAccount());

    expect(screen.getByText("Send")).toBeVisible();
    expect(screen.getByText("Receive")).toBeVisible();
  });

  it("opens the Earn deposit from Solana Stake while ptxEarnSolStaking is on, with no redirect", async () => {
    const account = genAccount("solana-context-menu", {
      currency: getCryptoCurrencyById("solana"),
    });
    account.spendableBalance = new BigNumber(1_000_000_000);
    render(
      <CustomLiveAppProvider>
        <AccountContextMenu account={account}>
          <div>account row</div>
        </AccountContextMenu>
      </CustomLiveAppProvider>,
      { initialState: withFlagOverrides({ ptxEarnSolStaking: { enabled: true } }) },
    );

    fireEvent.contextMenu(await screen.findByText("account row"));
    fireEvent.click(await screen.findByText(/^(Stake|Earn)$/));

    expect(mockNavigate).toHaveBeenCalledWith("/earn", {
      state: expect.objectContaining({ intent: "deposit", cryptoAssetId: "solana" }),
    });
  });
});
