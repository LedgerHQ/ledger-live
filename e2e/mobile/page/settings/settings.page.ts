import { Step } from "jest-allure2-reporter/api";
import { byId } from "@e2e/helpers/elements/native";
import { isNewSettingsEnabled } from "@e2e/utils/featureFlagUtils";

export default class SettingsPage {
  private readonly generalSettingsButton = byId("general-settings-card-title");
  private readonly helpSettingsButton = byId("help-settings-card");

  @Step("Go to General Settings")
  async navigateToGeneralSettings() {
    if (isNewSettingsEnabled()) {
      await app.newSettings.goToSection("general");
      return;
    }
    await this.generalSettingsButton.tap();
  }

  @Step("Go to Security Settings")
  async navigateToSecuritySettings() {
    if (isNewSettingsEnabled()) {
      await app.newSettings.goToSection("security");
      return;
    }
    await this.generalSettingsButton.tap();
  }

  @Step("Go to Help Settings")
  async navigateToHelpSettings() {
    if (isNewSettingsEnabled()) {
      await app.newSettings.goBack();
      await app.myWallet.tapHelp();
      await app.myWallet.expectHelpScreenVisible();
      return;
    }
    await this.helpSettingsButton.tap();
  }
}
