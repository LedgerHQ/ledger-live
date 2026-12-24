import { byId } from "@e2e-mobile/components/ElementHandle";
import { NewSettingsPage } from "@e2e-mobile/pages/new-settings.page";
import { isFeatureEnabled } from "@e2e-mobile/utils/featureFlags";
import { step } from "@wdio/allure-reporter";

export class SettingsPage {
  // components
  private readonly newSettings = new NewSettingsPage();
  private readonly generalSettingsButton = byId("general-settings-card-title");
  private readonly helpSettingsButton = byId("help-settings-card-title");

  // steps
  async navigateToGeneralSettings() {
    await step("Go to General Settings", async () => {
      if (isFeatureEnabled("newSettings")) {
        await this.newSettings.goToSection("general");
        return;
      }
      await this.generalSettingsButton.tap();
    });
  }

  async navigateToSecuritySettings() {
    await step("Go to Security Settings", async () => {
      if (isFeatureEnabled("newSettings")) {
        await this.newSettings.goToSection("security");
        return;
      }
      await this.generalSettingsButton.tap();
    });
  }

  async navigateToHelpSettings() {
    await step("Go to Help Settings", async () => {
      if (isFeatureEnabled("newSettings")) {
        await this.newSettings.goToHelp();
        return;
      }
      await this.helpSettingsButton.tap();
    });
  }
}
