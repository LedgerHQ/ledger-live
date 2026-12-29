import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { byId } from "@e2e-mobile/components/ElementHandle";
import { SettingsPage } from "@e2e-mobile/pages/settings.page";
import { isFeatureEnabled } from "@e2e-mobile/utils/featureFlags";
import { sendToHomeAndBack } from "@e2e-mobile/utils/DeviceUtils";
import { step } from "@wdio/allure-reporter";

export class MainNavigationPage {
  // components
  private readonly topBarDiscover = byId("topbar-discover");
  private readonly topBarMyWallet = byId("topbar-mywallet");
  private readonly myWalletHeaderSettingsButton = byId("my-wallet-header-settings-button");
  private readonly myWalletHelpAction = byId("my-wallet-quick-action-help");
  private readonly settings = new SettingsPage();

  // steps
  async waitForWallet40Ready(timeout = TIMEOUT.xxlarge) {
    await step("Wait for Wallet 4.0 navigation to be ready", async () => {
      await this.topBarDiscover.waitVisible(timeout);
      // Backgrounding should end a stuck splash reveal, which makes every tap take 10 s
      if (driver.isAndroid) {
        await sendToHomeAndBack(1_000);
        await this.topBarDiscover.waitVisible(timeout);
      }
    });
  }

  async navigateToSettings() {
    await step("Navigate to Settings", async () => {
      await this.topBarMyWallet.tap();
      await this.myWalletHeaderSettingsButton.tap();
    });
  }

  async navigateToHelp() {
    await step("Navigate to Help", async () => {
      if (isFeatureEnabled("newSettings")) {
        await this.topBarMyWallet.tap();
        await this.myWalletHelpAction.tap();
        return;
      }
      await this.navigateToSettings();
      await this.settings.navigateToHelpSettings();
    });
  }
}
