import React from "react";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account, AccountLike, DistributionItem } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { render, screen } from "tests/testSetup";
import {
  buildDistributionItem,
  makeIntegrationTokenCurrency,
} from "tests/utils/distributionTestUtils";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import { GeoRestrictionBanner } from "..";

jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));

const TEST_ID = "asset-detail-geo-restriction-geoRestricted";
const usdc = makeIntegrationTokenCurrency("ethereum/erc20/usd__coin", "USDC", "USD Coin");

const adiAccount = (id: string, readiness?: Account["readiness"]): Account => ({
  ...genAccount(id, { currency: getCryptoCurrencyById("adi"), subAccountsCount: 0 }),
  readiness,
});

const renderBanner = (accounts: Account[], itemAccounts: AccountLike[]) => {
  const distributionItem: DistributionItem = buildDistributionItem({ accounts: itemAccounts });
  return render(<GeoRestrictionBanner distributionItem={distributionItem} />, {
    initialState: { accounts },
  });
};

describe("GeoRestrictionBanner", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows the banner for a restricted account", () => {
    const account = adiAccount("restricted", { ready: false, reason: "geoRestricted" });

    renderBanner([account], [account]);

    expect(screen.getByTestId(TEST_ID)).toBeVisible();
    expect(screen.getByText("Limited availability")).toBeVisible();
  });

  it("shows the banner for a token account whose parent is restricted", () => {
    const parent = adiAccount("parent", { ready: false, reason: "geoRestricted" });
    const tokenAccount = genTokenAccount(0, parent, usdc);

    renderBanner([parent], [tokenAccount]);

    expect(screen.getByTestId(TEST_ID)).toBeVisible();
  });

  it("shows the banner when one account of a multi-network asset is restricted", () => {
    const ready = adiAccount("ready", { ready: true });
    const restricted = adiAccount("restricted", { ready: false, reason: "geoRestricted" });

    renderBanner([ready, restricted], [ready, restricted]);

    expect(screen.getByTestId(TEST_ID)).toBeVisible();
  });

  it.each([
    ["undefined readiness", undefined],
    ["ready", { ready: true }],
    ["another reason", { ready: false, reason: "activationRequired" }],
  ])("hides the banner for an account with %s", (_label, readiness) => {
    const account = adiAccount("account", readiness);

    renderBanner([account], [account]);

    expect(screen.queryByTestId(TEST_ID)).toBeNull();
  });

  it("hides the banner for a token account whose parent is not in the store", () => {
    const parent = adiAccount("parent", { ready: false, reason: "geoRestricted" });

    renderBanner([], [genTokenAccount(0, parent, usdc)]);

    expect(screen.queryByTestId(TEST_ID)).toBeNull();
  });

  it("hides the banner without a distribution item", () => {
    render(<GeoRestrictionBanner />);

    expect(screen.queryByTestId(TEST_ID)).toBeNull();
  });

  it("opens the support article from Learn more", async () => {
    const account = adiAccount("restricted", { ready: false, reason: "geoRestricted" });

    const { user } = renderBanner([account], [account]);
    await user.click(screen.getByTestId(`${TEST_ID}-action`));

    expect(openURL).toHaveBeenCalledWith(urls.adiGeoRestriction);
  });
});
