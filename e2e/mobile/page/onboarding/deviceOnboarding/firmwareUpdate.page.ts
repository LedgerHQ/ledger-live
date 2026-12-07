import { Step } from "jest-allure2-reporter/api";
import { waitForIosTransitionEnd } from "@e2e/helpers/commonHelpers";
import { byId } from "@e2e/helpers/elements/native";
import { TIMEOUT } from "@e2e/utils/timeouts";

export default class FirmwareUpdatePage {
  private readonly releaseNotes = byId("firmware-update-release-notes");
  private readonly backButton = byId("navigation-header-back-button");

  @Step("Expect the firmware update screen")
  async expectVisible() {
    await this.releaseNotes.waitVisible(TIMEOUT.xlarge);
  }

  @Step("Leave the firmware update screen")
  async leave() {
    await waitForIosTransitionEnd();
    await this.backButton.tap();
  }

  @Step("Expect the firmware update screen to be gone")
  async expectClosed() {
    await this.releaseNotes.waitNotVisible();
  }
}
