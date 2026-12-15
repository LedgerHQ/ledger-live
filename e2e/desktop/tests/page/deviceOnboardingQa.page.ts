import { expect } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { AppPage } from "tests/page/abstractClasses";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

const QA_SCREEN_HASH = "#/settings/developer/device-onboarding-qa";

/** The Developer QA screen that starts the device onboarding funnel, and the funnel host it mounts. */
export class DeviceOnboardingQaPage extends AppPage {
  private readonly connectButton = this.page.getByRole("button", { name: "Connect" });
  private readonly funnelReadOnlyAtEntry = this.page.getByTestId("device-onboarding-qa-read-only");
  private readonly funnelStatus = this.page.getByTestId("device-onboarding-qa-status");
  private readonly checksScreen = this.page.getByTestId("device-onboarding-checks");
  private readonly checksQuitButton = this.page.getByTestId("device-onboarding-checks-quit");
  private readonly checksStartButton = this.page.getByTestId("device-onboarding-checks-start");
  private readonly checksSkipUpdateButton = this.page.getByTestId(
    "device-onboarding-checks-skip-update",
  );
  private readonly checksContinueButton = this.page.getByTestId(
    "device-onboarding-checks-continue",
  );
  private readonly updateOfferDialog = this.page.getByTestId("firmware-update-available-dialog");
  private readonly exitPanel = this.page.getByTestId("device-onboarding-qa-exit");
  private readonly quitConfirmation = this.page.getByTestId("device-onboarding-quit-confirmation");
  private readonly quitConfirmationLeave = this.page.getByTestId(
    "device-onboarding-quit-confirmation-leave",
  );
  private readonly quitConfirmationContinue = this.page.getByTestId(
    "device-onboarding-quit-confirmation-continue",
  );

  @step("Open the device onboarding QA screen")
  async open() {
    await this.page.evaluate(hash => {
      window.location.hash = hash;
    }, QA_SCREEN_HASH);
    await expect(this.connectButton).toBeVisible({ timeout: TIMEOUT.large });
  }

  @step("Start the funnel from the QA screen")
  async connect() {
    await this.connectButton.click();
  }

  @step("Expect the funnel to be running")
  async expectFunnelRunning() {
    await expect(this.funnelStatus).toContainText("running", { timeout: TIMEOUT.xlarge });
  }

  @step("Expect the genuine check screen, ready to start")
  async expectChecksReady() {
    await expect(this.checksScreen).toBeVisible({ timeout: TIMEOUT.xlarge });
    await expect(this.checksStartButton).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Start the genuine check")
  async startChecks() {
    await this.checksStartButton.click();
  }

  @step("Expect the OS update offer")
  async expectUpdateOffer() {
    await expect(this.updateOfferDialog).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Dismiss the OS update offer")
  async dismissUpdateOffer() {
    await this.page.keyboard.press("Escape");
    await expect(this.updateOfferDialog).toBeHidden();
  }

  @step("Skip the OS update")
  async skipUpdate() {
    await this.checksSkipUpdateButton.click();
  }

  @step("Expect the genuine check to have succeeded")
  async expectChecksSucceeded() {
    await expect(this.checksContinueButton).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Expect the funnel to have started read-only: $0")
  async expectReadOnlyAtEntry(readOnly: boolean) {
    await expect(this.funnelReadOnlyAtEntry).toContainText(readOnly ? "yes" : "no");
  }

  @step("Close the funnel from the genuine check screen")
  async closeFunnel() {
    await this.checksQuitButton.click();
  }

  @step("Expect the quit confirmation")
  async expectQuitConfirmation() {
    await expect(this.quitConfirmation).toBeVisible({ timeout: TIMEOUT.large });
  }

  @step("Leave the funnel from the quit confirmation")
  async leaveFromQuitConfirmation() {
    await this.quitConfirmationLeave.click();
  }

  @step("Continue the setup from the quit confirmation")
  async continueFromQuitConfirmation() {
    await this.quitConfirmationContinue.click();
    await expect(this.quitConfirmation).toBeHidden();
  }

  @step("Expect the QA screen back, with the funnel exit reason $0")
  async expectExitedWith(reason: string) {
    await expect(this.connectButton).toBeVisible({ timeout: TIMEOUT.xlarge });
    await expect(this.exitPanel).toContainText(reason);
  }
}
