import React from "react";
import { Route, Routes } from "react-router";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { maticEth, usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { sanitizeAssetNameForTestId } from "@features/platform-assets-table";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { render, screen, within, withFlagOverrides } from "tests/testSetup";
import { importLLDCoinFamily } from "~/renderer/families";
import { clearLLDCoinFamilyCache } from "~/renderer/families/registry";
import { getAccountUrl } from "~/renderer/utils";
import AccountDetailRoute from "../AccountDetailRoute";

const ethAccount = genAccount("account-detail-family-contract-eth", {
  currency: getCryptoCurrencyById("ethereum"),
});
const openToken = genTokenAccount(0, ethAccount, usdcToken);
const lockedToken = genTokenAccount(1, ethAccount, maticEth);
const account: Account = { ...ethAccount, subAccounts: [openToken, lockedToken] };
const mockFamilyRules = {
  AccountSubHeader: () => <div data-testid="family-sub-header" />,
  isTransferDisabled: (acc: AccountLike) => acc.id === lockedToken.id,
  getAssetTagI18nKey: (acc: AccountLike) =>
    acc.id === lockedToken.id ? "operation.type.LOCK" : undefined,
};
let mockFamilyGate = Promise.resolve();

jest.mock("~/renderer/families/loaders", () => {
  const actual = jest.requireActual<typeof import("~/renderer/families/loaders")>(
    "~/renderer/families/loaders",
  );

  return {
    lldFamilyLoaders: actual.lldFamilyLoaders.map(loader => {
      if (loader.family !== "evm") return loader;
      return {
        ...loader,
        importFamily: () =>
          mockFamilyGate
            .then(() => loader.importFamily())
            .then(module => ({
              default: { ...module.default, ...mockFamilyRules },
            })),
      };
    }),
  };
});

function renderAccountPage() {
  return render(
    <Routes>
      <Route path="/account/:id/*" element={<AccountDetailRoute />} />
    </Routes>,
    {
      initialRoute: getAccountUrl(account.id),
      initialState: {
        ...withFlagOverrides({ accountDetail: { enabled: true } }),
        accounts: [account],
      },
    },
  );
}

beforeAll(async () => {
  await importLLDCoinFamily(account.currency.family);
});

afterEach(() => {
  mockFamilyGate = Promise.resolve();
});

describe("AccountDetail family contract", () => {
  it("shows the family's sub header", async () => {
    renderAccountPage();

    expect(await screen.findByTestId("family-sub-header")).toBeVisible();
  });

  it("leaves the assets the family can't transfer out of the Send picker", async () => {
    const { user } = renderAccountPage();

    await user.click(await screen.findByTestId("account-detail-hero-actions-send"));

    const picker = await screen.findByTestId("account-detail-asset-picker");
    expect(within(picker).getByTestId("account-detail-asset-picker-ethereum")).toBeVisible();
    expect(within(picker).getByTestId(`account-detail-asset-picker-${usdcToken.id}`)).toBeVisible();
    expect(
      within(picker).queryByTestId(`account-detail-asset-picker-${maticEth.id}`),
    ).not.toBeInTheDocument();
  });

  it("tags only the assets the family gives a tag to", async () => {
    renderAccountPage();

    const assets = await screen.findByTestId("account-detail-assets");
    const tag = within(assets).getByTestId(/^w40-asset-row-tag-/);
    const maticRowId = sanitizeAssetNameForTestId(`${maticEth.name}-${maticEth.id}`);
    expect(tag).toHaveTextContent("Locked");
    expect(within(assets).getByTestId(`w40-asset-row-${maticRowId}`)).toContainElement(tag);
  });

  it("shows the assets while the family loads, then tags them", async () => {
    let releaseFamily!: () => void;
    mockFamilyGate = new Promise(resolve => {
      releaseFamily = resolve;
    });
    clearLLDCoinFamilyCache(account.currency.family);
    renderAccountPage();

    const assets = await screen.findByTestId("account-detail-assets");
    expect(within(assets).queryByTestId(/^w40-asset-row-tag-/)).not.toBeInTheDocument();

    releaseFamily();

    expect(await screen.findByTestId(/^w40-asset-row-tag-/)).toHaveTextContent("Locked");
  });
});
