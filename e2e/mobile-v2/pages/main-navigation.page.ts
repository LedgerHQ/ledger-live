import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { byId } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export class MainNavigationPage {
  // components
  private readonly topBarDiscover = byId("topbar-discover");
  private readonly topBarMyWallet = byId("topbar-mywallet");
  private readonly myWalletHeaderSettingsButton = byId("my-wallet-header-settings-button");

  // steps
  async waitForWallet40Ready(timeout = TIMEOUT.xxlarge) {
    await step("Wait for Wallet 4.0 navigation to be ready", async () => {
      await this.topBarDiscover.waitVisible(timeout);
    });
  }

  async navigateToSettings() {
    await step("Navigate to Settings", async () => {
      await this.topBarMyWallet.tap();
      await this.myWalletHeaderSettingsButton.tap();
    });
  }
}
