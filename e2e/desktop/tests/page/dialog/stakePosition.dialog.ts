import { expect } from "@playwright/test";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { Dialog } from "tests/component/dialog.component";
import { step } from "tests/misc/reporters/step";

/** The figures of the details, formatted as the app shows them. */
export type StakePositionFigures = {
  totalRewards?: string;
  currentBalance?: string;
  /** A figure the backend does not send is absent, and its row is hidden. */
  initialDeposit?: string;
  apyBadge?: string;
  status: string;
  validatorName?: string;
};

/**
 * The buttons of the dialog have no test id, and two screens show a "Deactivate" button: each one
 * is found by role and name inside its screen. The device step opens a second dialog over this
 * one, so nothing here goes through the base `content`.
 */
export class StakePositionDialog extends Dialog {
  private readonly dialog = this.page.getByTestId("stake-position-dialog");
  private readonly details = this.dialog.getByTestId("stake-position-details");
  private readonly rewards = this.details.getByTestId("stake-position-rewards");
  private readonly confirmation = this.dialog.getByTestId("stake-position-confirm");
  private readonly deviceStep = this.page
    .getByTestId("device-intent-executor-dialog")
    .getByTestId("stake-position-signature-continue");
  // Exact names, since a loading button is also named after its spinner.
  private readonly deactivateButton = this.details.getByRole("button", {
    name: "Deactivate",
    exact: true,
  });
  private readonly confirmDeactivateButton = this.confirmation.getByRole("button", {
    name: "Deactivate",
    exact: true,
  });
  private readonly detailsFigure = (text: string) => this.details.getByText(text, { exact: true });

  /**
   * `getFigures` is read again on every attempt: a stale answer makes the dialog read the position
   * again after a few seconds, and the figures it then shows are those of the latest answer.
   */
  @step("Expect the stake position details to show the figures the backend returned")
  async expectDetailsVisible(getFigures: () => StakePositionFigures) {
    await expect(this.details).toBeVisible();
    await expect(async () => this.expectFigures(getFigures())).toPass({
      timeout: TIMEOUT.xlarge,
    });
  }

  private async expectFigures(figures: StakePositionFigures) {
    if (figures.totalRewards === undefined) await expect(this.rewards).toBeHidden();
    else await expect(this.rewards.getByText(figures.totalRewards, { exact: true })).toBeVisible();
    for (const figure of [
      figures.currentBalance,
      figures.initialDeposit,
      figures.apyBadge,
      figures.status,
      figures.validatorName,
    ]) {
      if (figure !== undefined) await expect(this.detailsFigure(figure)).toBeVisible();
    }
    // The label of a row the backend gave no figure for: a fallback value would show it.
    const absentRows = [
      ["Current balance", figures.currentBalance],
      ["Initial deposit", figures.initialDeposit],
      ["Current APY", figures.apyBadge],
    ] as const;
    for (const [label, figure] of absentRows) {
      if (figure === undefined) await expect(this.detailsFigure(label)).toBeHidden();
    }
  }

  @step("Click `Deactivate` in the stake position details")
  async clickDeactivate() {
    // Disabled while the account syncs: the dialog syncs it when its data is over a minute old.
    await expect(this.deactivateButton).toBeEnabled({ timeout: TIMEOUT.xxlarge });
    await this.deactivateButton.click();
  }

  @step("Confirm the deactivation")
  async confirmDeactivation() {
    await expect(this.confirmation).toBeVisible();
    await expect(this.confirmDeactivateButton).toBeEnabled();
    await this.confirmDeactivateButton.click();
  }

  @step("Expect the device step of the stake position")
  async expectDeviceStep() {
    await expect(this.deviceStep).toBeVisible({ timeout: TIMEOUT.xlarge });
  }
}
