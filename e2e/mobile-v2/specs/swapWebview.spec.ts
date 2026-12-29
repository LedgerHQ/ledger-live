import { addAttachment } from "@wdio/allure-reporter";
import pages from "@e2e-mobile/pages/pages";
import { swapSetup } from "@e2e-mobile/bridge/server";
import { switchToNativeApp } from "@e2e-mobile/context/SwitchToNativeApp";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";

const attachScreenshot = async (name: string) =>
  addAttachment(name, Buffer.from(await driver.takeScreenshot(), "base64"), "image/png");

describe("Swap webview without accounts", () => {
  before(async () => {
    await InitializationManager.initialize({
      featureFlags: {
        ptxSwapLiveAppMobile: { enabled: true, params: { manifest_id: "swap-live-app-stg-aws" } },
      },
    });
    await pages.portfolio.waitForPageToLoad();
    await swapSetup();
  });

  it("shows the swap page inside the webview", async () => {
    await pages.swap.openDeeplink();
    await pages.swap.expectSwapPage();
    await pages.swapLiveApp.expectLiveApp();
  });

  it("runs script inside the webview", async () => {
    const page = await driver.execute(() => ({ title: document.title, host: location.host }));
    await addAttachment("Webview page", JSON.stringify(page), "application/json");
    expect(page.title.toLowerCase()).toContain("swap");
    await attachScreenshot("Swap page");
  });

  it("opens the native asset list from a webview button", async () => {
    await pages.swapLiveApp.tapFromCurrency();
    await switchToNativeApp();
    await driver.waitUntil(
      async () => (await driver.getPageSource()).includes('name="asset-item-BTC"'),
      { timeout: 30_000, timeoutMsg: "The native asset list did not open" },
    );
    await attachScreenshot("Native asset list");
  });
});
