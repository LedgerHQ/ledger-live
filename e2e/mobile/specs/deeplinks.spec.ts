import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { swapSetup } from "@e2e/bridge/server";
import { escapeHtml, setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { allure } from "jest-allure2-reporter/api";

const isSmokeTestRun = process.env.INPUTS_TEST_FILTER?.includes("@smoke");

setTeamOwner(Team.WALLET_XP);
$TmsLink("B2CQA-1837");
const tags: string[] = ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"];
tags.forEach(tag => $Tag(tag));
describe("Deeplinks", () => {
  const account = Account.ETH_2;
  const ethereumLong = "ethereum";
  const bitcoinLong = "bitcoin";
  const randomLiveApp = app.discover.getRandomLiveApp();

  beforeAll(async () => {
    await app.init({
      speculosApp: account.currency.speculosApp,
      cliCommands: [liveDataCommand(account)],
      featureFlags: {
        ptxSwapLiveAppMobile: {
          enabled: true,
          params: {
            manifest_id:
              process.env.PRODUCTION === "true" ? "swap-live-app-aws" : "swap-live-app-stg-aws",
          },
        },
      },
    });
    await app.mainNavigation.waitForWallet40Ready();
  });

  beforeEach(async () => {
    // workaround: modular drawer blocks deeplink
    await app.modularDrawer.tapDrawerCloseButton({ onlyIfVisible: true });
  });

  (isSmokeTestRun ? it.skip : it)("should open My Ledger page", async () => {
    await app.manager.openViaDeeplink();
    await app.manager.expectManagerPage();
  });

  $Tag("@smoke");
  it("Open the account page from a deeplink", async () => {
    await app.assetAccountsPage.openViaDeeplink();
    await app.accounts.waitForAccountsPageToLoad();
  });

  (isSmokeTestRun ? it.skip : it)(
    "should open ETH Account Asset page when given currency param",
    async () => {
      await app.assetAccountsPage.openViaDeeplink(ethereumLong);
      await app.assetAccountsPage.waitForAccountAssetsToLoad(ethereumLong);
    },
  );

  (isSmokeTestRun ? it.skip : it)(
    "should open BTC Account Asset page when given currency param",
    async () => {
      await app.assetAccountsPage.openViaDeeplink(bitcoinLong);
      await app.assetAccountsPage.waitForAccountAssetsToLoad(bitcoinLong);
    },
  );

  (isSmokeTestRun ? it.skip : it)("should open Custom Lock Screen page", async () => {
    await app.customLockscreen.openViaDeeplink();
    await app.customLockscreen.expectCustomLockscreenPage();
  });

  (isSmokeTestRun ? it.skip : it)(
    "should open the Discover page and search for a live app",
    async () => {
      allure.descriptionHtml(`<p>Live app: ${escapeHtml(randomLiveApp)}</p>`);
      await app.discover.openViaDeeplink();
      await app.discover.typeInCatalogSearchBar(randomLiveApp);
      await app.discover.expectCatalogAppCard(randomLiveApp);
      await app.discover.tapCatalogSearchCancel();
      await app.discover.expectDiscoverPage();
    },
  );

  (isSmokeTestRun ? it.skip : it)("should open discovery to a live App", async () => {
    allure.descriptionHtml(`<p>Live app: ${escapeHtml(randomLiveApp)}</p>`);
    await app.discover.openViaDeeplink(randomLiveApp);
    await app.discover.expectApp(randomLiveApp);
  });

  (isSmokeTestRun ? it.skip : it)("should open discovery to Kiln Widget live App", async () => {
    await app.discover.openViaDeeplink("Kiln-Widget");
    await app.discover.expectApp("Kiln-Widget");
  });

  setTeamOwner(Team.SWAP);
  (isSmokeTestRun ? it.skip : it)("should open Swap Form page", async () => {
    await swapSetup();
    await app.swap.openViaDeeplink();
    await app.swapLiveApp.expectSwapLiveApp();
  });

  (isSmokeTestRun ? it.skip : it)(
    "should open Asset page for Bitcoin from a market deeplink",
    async () => {
      await app.market.openViaDeeplink(bitcoinLong);
      await app.assetAccountsPage.expectAssetPage(bitcoinLong);
    },
  );

  (isSmokeTestRun ? it.skip : it)("should open Send pages", async () => {
    await app.send.openViaDeeplink();
    await app.send.expectFirstStep();
    await app.mainNavigation.openPortfolioViaDeeplink();
    await app.send.sendViaDeeplink(ethereumLong);
    await app.send.expectFirstStep();
    await app.common.expectSearch(ethereumLong);
  });

  (isSmokeTestRun ? it.skip : it)("should open Asset page for Bitcoin", async () => {
    await app.assetAccountsPage.openAssetPageViaDeeplink(bitcoinLong);
    await app.assetAccountsPage.expectAssetPage(bitcoinLong);
  });

  (isSmokeTestRun ? it.skip : it)("should open Asset page for Ethereum", async () => {
    await app.assetAccountsPage.openAssetPageViaDeeplink(ethereumLong);
    await app.assetAccountsPage.expectAssetPage(ethereumLong);
  });

  (isSmokeTestRun ? describe.skip : describe)("Deeplinks", () => {
    const TOP_CRYPTOS = [Currency.BTC, Currency.ETH];

    it("Open add account from a deeplink", async () => {
      await app.addAccount.openViaDeeplink();
      await app.modularDrawer.validateAssetsScreen(TOP_CRYPTOS);
    });

    it("Open receive from a deeplink", async () => {
      await app.receive.openViaDeeplink();
      await app.modularDrawer.validateAssetsScreen(TOP_CRYPTOS);
    });

    it("Open receive on a selected account from a deeplink", async () => {
      await app.mainNavigation.openPortfolioViaDeeplink();
      await app.receive.receiveViaDeeplink(ethereumLong);
      await app.modularDrawer.validateAccountsScreen([account.accountName]);
    });
  });
});
