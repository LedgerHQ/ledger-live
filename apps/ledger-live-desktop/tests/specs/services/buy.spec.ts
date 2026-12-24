import test from "../../fixtures/common";
import { expect } from "@playwright/test";
import { Layout } from "../../component/layout.component";
import { PortfolioPage } from "../../page/portfolio.page";
import { AssetPage } from "../../page/asset.page";
import { AccountsPage } from "../../page/accounts.page";
import { AccountPage } from "../../page/account.page";
import { SettingsPage } from "../../page/settings.page";
import { MarketPage } from "../../page/market.page";
import { LiveAppWebview } from "../../models/LiveAppWebview";
import { Drawer } from "../../component/drawer.component";
import { BUY_SELL_UI_APP_ID } from "@ledgerhq/live-common/wallet-api/constants";

test.use({
  userdata: "1AccountBTC1AccountETH",
  featureFlags: {
    portfolioExchangeBanner: { enabled: true },
  },
});

const BITCOIN_ACCOUNT_WALLET_API_ID = "2d23ca2a-069e-579f-b13d-05bc706c7583";

let testServerIsRunning = false;

test.beforeAll(async () => {
  // Check that dummy app in tests/dummy-ptx-app has been started successfully
  testServerIsRunning = await LiveAppWebview.startLiveApp("dummy-ptx-app/public", {
    name: "Buy App",
    id: BUY_SELL_UI_APP_ID,
    apiVersion: "^2.0.0",
    permissions: ["account.request"],
  });

  if (!testServerIsRunning) {
    console.warn("Stopping Buy/Sell test setup");
    return;
  }
});

test.afterAll(async () => {
  if (testServerIsRunning) {
    await LiveAppWebview.stopLiveApp();
  }
});

test("Buy / Sell @smoke", async ({ page, electronApp }) => {
  if (!testServerIsRunning) {
    console.warn("Test server not running - Cancelling Buy/Sell E2E test");
    return;
  }

  const layout = new Layout(page);
  const portfolioPage = new PortfolioPage(page);
  const liveAppWebview = new LiveAppWebview(page, electronApp);
  const assetPage = new AssetPage(page);
  const drawer = new Drawer(page);
  const accountPage = new AccountPage(page);
  const accountsPage = new AccountsPage(page);
  // const settingsPage = new SettingsPage(page);
  // const marketPage = new MarketPage(page);

  await test.step("Navigate to Buy app from portfolio quick action", async () => {
    await portfolioPage.startBuyFlow();
    await liveAppWebview.waitForLoaded();
    await liveAppWebview.waitForText("theme: dark");
    await liveAppWebview.waitForText("lang: en");
    await liveAppWebview.waitForText("locale: en-US");
    await liveAppWebview.waitForText("currencyTicker: USD");
    await expect.soft(page).toHaveScreenshot("buy-app-opened.png", {
      mask: [page.locator("webview")],
    });
  });

  // await test.step("Navigate to Buy app from market with account selection", async () => {
  //   await layout.goToMarket();
  //   await marketPage.openBuyPageWithAccountSelection("usdt", "Ethereum 2");
  //   await liveAppWebview.waitForText("theme: dark");
  //   await liveAppWebview.waitForText("currency: ethereum/erc20/usd_tether__erc20_");
  //   await liveAppWebview.waitForText("account: mock:1:ethereum:true_ethereum_1:");
  //   await liveAppWebview.waitForText("mode: buy");
  //   await liveAppWebview.waitForText("lang: en");
  //   await liveAppWebview.waitForText("locale: en-US");
  //   await liveAppWebview.waitForText("currencyTicker: USD");
  //   await expect.soft(page).toHaveScreenshot("buy-app-opened.png", {
  //     mask: [page.locator("webview")],
  //   });
  // });

  await test.step("Navigate to Buy app from asset", async () => {
    await layout.goToPortfolio();
    await portfolioPage.navigateToAsset("ethereum");
    await assetPage.startBuyFlow();
    await drawer.waitForAssetAccountSelectorVisible();
    const ethereumNetwork = page.getByTestId("network-item-name-Ethereum");
    const ethereumAccount = drawer.getAccountButton("Ethereum 1");
    await expect(ethereumNetwork.or(ethereumAccount)).toBeVisible();
    if (await ethereumNetwork.isVisible()) {
      await drawer.selectNetwork("Ethereum");
    }
    await drawer.selectAccount("Ethereum 1");
    await liveAppWebview.waitForText("theme: dark");
    await liveAppWebview.waitForText("lang: en");
    await liveAppWebview.waitForText("locale: en-US");
    await liveAppWebview.waitForText("currencyTicker: USD");
    await liveAppWebview.waitForText("currency: ethereum");
    await liveAppWebview.waitForText("mode: buy");
  });

  await test.step("Navigate to Buy app from account", async () => {
    await layout.goToAccounts();
    await accountsPage.navigateToAccountByName("Bitcoin 1 (legacy)");
    await accountPage.navigateToBuy();
    await liveAppWebview.waitForText("theme: dark");
    await liveAppWebview.waitForText("currency: bitcoin");
    await liveAppWebview.waitForText(`account: ${BITCOIN_ACCOUNT_WALLET_API_ID}`);
    await liveAppWebview.waitForText("lang: en");
    await liveAppWebview.waitForText("locale: en-US");
    await liveAppWebview.waitForText("currencyTicker: USD");
    await liveAppWebview.waitForText("mode: buy");
  });

  await test.step("Navigate to Buy app from account", async () => {
    await layout.goToAccounts();
    await accountsPage.navigateToAccountByName("Bitcoin 1 (legacy)");
    await accountPage.navigateToSell();
    await liveAppWebview.waitForText("theme: dark");
    await liveAppWebview.waitForText("currency: bitcoin");
    await liveAppWebview.waitForText(`account: ${BITCOIN_ACCOUNT_WALLET_API_ID}`);
    await liveAppWebview.waitForText("lang: en");
    await liveAppWebview.waitForText("locale: en-US");
    await liveAppWebview.waitForText("currencyTicker: USD");
    await liveAppWebview.waitForText("mode: sell");
  });
});
