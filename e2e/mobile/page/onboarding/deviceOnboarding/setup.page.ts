import { Step } from "jest-allure2-reporter/api";
import { waitForIosTransitionEnd } from "@e2e/helpers/commonHelpers";
import { byId } from "@e2e/helpers/elements/native";
import { TIMEOUT } from "@e2e/utils/timeouts";

export type SetupStage = "checks" | "pin" | "setupChoice" | "security" | "restore";

/** The Setup screen of the unseeded funnel: the genuine check, then the steps done on the device. */
export default class SetupPage {
  private readonly screen = byId("device-onboarding-setup");
  private readonly closeButton = byId("device-onboarding-setup-close");
  private readonly recoveryPhraseRestoreDescription = byId(
    "device-onboarding-setup-stage-description-restore-recoveryPhrase",
  );
  private readonly stageTitle = (stage: SetupStage) =>
    byId(`device-onboarding-setup-stage-title-${stage}`);

  @Step("Expect the Setup screen to show the {{0}} stage")
  async expectStage(stage: SetupStage) {
    await this.stageTitle(stage).waitVisible(TIMEOUT.xxlarge);
  }

  @Step("Expect the Setup screen to ask for the recovery phrase")
  async expectRecoveryPhraseRestore() {
    await this.recoveryPhraseRestoreDescription.waitVisible(TIMEOUT.xxlarge);
  }

  @Step("Close the Setup screen")
  async quit() {
    await waitForIosTransitionEnd();
    await this.closeButton.tap();
  }

  @Step("Expect the Setup screen to be gone")
  async expectClosed() {
    await this.screen.waitNotVisible();
  }
}
