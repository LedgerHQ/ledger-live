import { byId } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export class SettingsPage {
  // components
  private readonly generalSettingsButton = byId("general-settings-card-title");
  private readonly helpSettingsButton = byId("help-settings-card-title");

  // steps
  async navigateToGeneralSettings() {
    await step("Go to General Settings", async () => {
      await this.generalSettingsButton.tap();
    });
  }

  async navigateToSecuritySettings() {
    await step("Go to Security Settings", async () => {
      await this.generalSettingsButton.tap();
    });
  }

  async navigateToHelpSettings() {
    await step("Go to Help Settings", async () => {
      await this.helpSettingsButton.tap();
    });
  }
}
