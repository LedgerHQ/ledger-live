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
  private readonly funnelCloseButton = this.page.getByRole("button", {
    name: "Close",
    exact: true,
  });
  private readonly exitPanel = this.page.getByTestId("device-onboarding-qa-exit");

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

  @step("Expect the funnel to have started read-only: $0")
  async expectReadOnlyAtEntry(readOnly: boolean) {
    await expect(this.funnelReadOnlyAtEntry).toContainText(readOnly ? "yes" : "no");
  }

  @step("Close the funnel")
  async closeFunnel() {
    await this.funnelCloseButton.click();
  }

  @step("Expect the QA screen back, with the funnel exit reason $0")
  async expectExitedWith(reason: string) {
    await expect(this.connectButton).toBeVisible({ timeout: TIMEOUT.xlarge });
    await expect(this.exitPanel).toContainText(reason);
  }
}
