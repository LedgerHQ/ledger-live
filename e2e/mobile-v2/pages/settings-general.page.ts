import { INTERVAL } from "@ledgerhq/live-e2e-shared/timeouts";
import { byId } from "@e2e-mobile/components/ElementHandle";
import { sendToHomeAndBack } from "@e2e-mobile/utils/DeviceUtils";
import { step } from "@wdio/allure-reporter";

export class SettingsGeneralPage {
  private readonly passwordSettingsSwitch = byId("password-settings-switch");
  private readonly passwordTextInput = byId("password-text-input");
  private readonly countervalueSettingsRow = byId("countervalue-settings-row");

  async togglePassword() {
    await step("Toggle password", async () => {
      await this.passwordSettingsSwitch.tap();
    });
  }

  async expectPasswordToggleValue(value: "ON" | "OFF") {
    await step(`Expect password toggle to be ${value}`, async () => {
      const expected = value === "ON";
      await this.passwordSettingsSwitch.expectToggleValue(expected);
    });
  }

  async enterNewPassword(passwordText: string) {
    await step("Enter new password", async () => {
      // iOS keeps the add screen's field under the confirm screen's, which comes last
      await this.passwordTextInput.atIndex(-1).replaceText(passwordText, { submit: true });
    });
  }

  async expectPreferredCurrencyButton() {
    await step("Expect preferred currency button", async () => {
      await this.countervalueSettingsRow.expectVisible();
    });
  }

  async setupPasswordAndLock(password: string) {
    await step("Setup password and lock", async () => {
      await this.expectPasswordToggleValue("OFF");
      await this.togglePassword();
      await this.enterNewPassword(password);
      await this.enterNewPassword(password);
      await this.expectPasswordToggleValue("ON");
      await this.sendToBackgroundAndBack();
    });
  }

  private async sendToBackgroundAndBack() {
    // Android only locks after a delay in the background:
    // https://github.com/LedgerHQ/ledger-live/blob/9a9d649c1175ecf1a884a0ae615dba96b208c374/apps/ledger-live-mobile/src/context/AuthPass/auth.hooks.ts#L54-L61
    await sendToHomeAndBack(driver.isAndroid ? INTERVAL.long : 0);
  }
}
