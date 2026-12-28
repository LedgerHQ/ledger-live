import { Step } from "jest-allure2-reporter/api";
import { byId } from "@e2e/helpers/elements/native";
import { TIMEOUT } from "@e2e/utils/timeouts";

/** The Recover app, opened from the device onboarding when the user accepts the offer. */
export default class RecoverPlayerPage {
  private readonly screen = byId("recover-player");

  @Step("Expect the Recover app to open")
  async expectVisible() {
    await this.screen.waitVisible(TIMEOUT.xxlarge);
  }
}
