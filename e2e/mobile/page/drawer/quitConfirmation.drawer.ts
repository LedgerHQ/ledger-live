import { Step } from "jest-allure2-reporter/api";
import { waitForIosTransitionEnd } from "@e2e/helpers/commonHelpers";
import { byId } from "@e2e/helpers/elements/native";
import { TIMEOUT } from "@e2e/utils/timeouts";

/** The bottom sheet that asks to confirm leaving the device onboarding. */
export default class QuitConfirmationDrawer {
  private readonly sheet = byId("device-onboarding-quit-confirmation");
  private readonly content = byId("device-onboarding-quit-confirmation-content");
  private readonly continueButton = byId("device-onboarding-quit-confirmation-continue");
  private readonly leaveButton = byId("device-onboarding-quit-confirmation-leave");

  @Step("Expect the quit confirmation")
  async expectVisible() {
    await this.content.waitFullyVisible(TIMEOUT.xlarge);
  }

  @Step("Stay in the setup from the quit confirmation")
  async stay() {
    await this.content.waitFullyVisible();
    await waitForIosTransitionEnd();
    await this.continueButton.tap();
  }

  @Step("Expect the quit confirmation to be gone")
  async expectClosed() {
    await this.sheet.waitNotVisible();
  }

  @Step("Leave from the quit confirmation")
  async leave() {
    await this.content.waitFullyVisible();
    await waitForIosTransitionEnd();
    await this.leaveButton.tap();
  }
}
