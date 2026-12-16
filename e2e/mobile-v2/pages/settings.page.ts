import { byId } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export class SettingsPage {
  // components
  private readonly helpSettingsButton = byId("help-settings-card-title");

  // steps
  async navigateToHelpSettings() {
    await step("Go to Help Settings", async () => {
      await this.helpSettingsButton.waitVisible();
      await this.helpSettingsButton.tap();
    });
  }
}
