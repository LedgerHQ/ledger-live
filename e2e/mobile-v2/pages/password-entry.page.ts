import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { byId } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export class PasswordEntryPage {
  private readonly passwordTextInput = byId("password-text-input");
  private readonly loginButton = byId("enabled-auth-unlock-login-button");

  async enterPassword(password: string) {
    await step("Enter password", async () => {
      // The Log in button only renders while the input is focused, so the keyboard must stay open.
      await this.passwordTextInput.replaceTextKeepKeyboard(password);
    });
  }

  async login() {
    await step("Login", async () => {
      await this.loginButton.tap();
    });
  }

  async expectLock() {
    await step("Expect lock", async () => {
      await this.passwordTextInput.expectVisible();
    });
  }

  async expectNoLock() {
    await step("Expect no lock", async () => {
      await this.passwordTextInput.expectNotVisible({ timeout: TIMEOUT.medium });
    });
  }
}
