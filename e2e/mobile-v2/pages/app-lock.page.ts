import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { byId } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export class AppLockPage {
  private readonly setupPasswordField = byId("app-lock-setup-password-field");
  private readonly setupPasswordContinue = byId("app-lock-setup-password-continue");
  private readonly confirmPasswordField = byId("app-lock-confirm-password-field");
  private readonly confirmPasswordButton = byId("app-lock-confirm-password-confirm");
  private readonly unlockScreen = byId("app-lock-unlock-screen");
  private readonly unlockField = byId("app-lock-unlock-field");
  private readonly unlockSubmit = byId("app-lock-unlock-submit");

  async choosePassword(password: string) {
    await step("Choose password", async () => {
      await this.setupPasswordField.replaceTextKeepKeyboard(password);
      await this.setupPasswordContinue.tap();
    });
  }

  async confirmPassword(password: string) {
    await step("Confirm password", async () => {
      await this.confirmPasswordField.replaceTextKeepKeyboard(password);
      await this.confirmPasswordButton.tap();
    });
  }

  async expectPasswordTooShort() {
    await step("Expect the password to be refused as too short", async () => {
      await this.setupPasswordField.expectVisible();
      await this.setupPasswordContinue.expectDisabled();
      await this.confirmPasswordField.expectNotVisible();
    });
  }

  async enterUnlockPassword(password: string) {
    await step("Enter unlock password", async () => {
      await this.unlockField.replaceTextKeepKeyboard(password);
    });
  }

  async unlock() {
    await step("Unlock", async () => {
      await this.unlockSubmit.tap();
    });
  }

  async expectLock() {
    await step("Expect lock", async () => {
      await this.unlockScreen.expectVisible();
    });
  }

  async expectNoLock() {
    await step("Expect no lock", async () => {
      await this.unlockScreen.expectNotVisible({ timeout: TIMEOUT.medium });
    });
  }
}
