import { expect } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { AppPage } from "tests/page/abstractClasses";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

// i18n `postOnboarding.dialog.actionCompletedLabel`
export const ACTION_COMPLETED_LABEL = "Complete";

const POST_ONBOARDING_ACTIONS = [
  PostOnboardingActionId.deviceOnboarded,
  PostOnboardingActionId.assetsTransfer,
  PostOnboardingActionId.syncAccounts,
  PostOnboardingActionId.discoverWallet,
];

// Nano S has no finish-onboarding widget (LIVE-26396): the LNS Upsell banner shows instead.
const hasFinishOnboardingWidget = (device: DeviceModelId) => device !== DeviceModelId.nanoS;

export class PostOnboardingPage extends AppPage {
  private readonly finishOnboardingWidget = this.page.getByTestId("finish-onboarding-widget");
  private readonly finishOnboardingDialog = this.page
    .getByRole("dialog")
    .filter({ has: this.page.locator("[data-post-onboarding-action-id]") });
  private readonly sideDrawer = this.page.getByTestId("side-drawer-container");
  private readonly completeMockActionButton = this.page.getByTestId(
    "postonboarding-complete-action-button",
  );

  private readonly actionRows = this.finishOnboardingDialog.getByTestId("post-onboarding-action");

  private actionRow(actionId: string) {
    return this.finishOnboardingDialog.locator(`[data-post-onboarding-action-id="${actionId}"]`);
  }

  @step("Expect finish-onboarding widget to be visible")
  async expectWidgetVisible() {
    await expect(this.finishOnboardingWidget).toBeVisible();
  }

  @step("Expect finish-onboarding widget to be hidden")
  async expectWidgetHidden() {
    await expect(this.finishOnboardingWidget).toBeHidden();
  }

  @step("Open finish-onboarding dialog from widget")
  async openDialogFromWidget() {
    await this.finishOnboardingWidget.click();
    await expect(this.finishOnboardingDialog).toBeVisible();
  }

  @step("Expect the finish-onboarding dialog to be open")
  async expectDialogVisible() {
    await expect(this.finishOnboardingDialog).toBeVisible();
  }

  @step("Expect the finish-onboarding dialog to stay closed")
  async expectDialogHidden() {
    await expect(this.finishOnboardingDialog).toBeHidden();
  }

  /** Unlike `expectActionPending`, it does not read the row text, which can hold "Complete" in its title. */
  @step("Expect post-onboarding action $0 to be not completed")
  async expectActionNotCompleted(actionId: string) {
    const row = this.actionRow(actionId);
    await expect(row).toBeVisible();
    await expect(row).toHaveAttribute("data-post-onboarding-action-completed", "false");
  }

  @step("Expect post-onboarding action $0 to be not listed")
  async expectActionNotListed(actionId: string) {
    await expect(this.actionRow(actionId)).toHaveCount(0);
  }

  /** Only a pending row takes a click, so its state stays a hard check before `clickAction`. */
  @step("Expect post-onboarding action $0 to be pending")
  async expectActionPending(actionId: string) {
    const row = this.actionRow(actionId);
    await expect(row).toBeVisible();
    await expect(row).toHaveAttribute("data-post-onboarding-action-completed", "false");
    await this.softExpect(async soft => {
      await soft(row).not.toContainText(ACTION_COMPLETED_LABEL);
    });
  }

  @step("Expect post-onboarding action $0 to be completed")
  async expectActionCompleted(actionId: string) {
    const row = this.actionRow(actionId);
    await expect(row).toBeVisible();
    await this.softExpect(async soft => {
      await Promise.all([
        soft(row).toContainText(ACTION_COMPLETED_LABEL),
        soft(row).toHaveAttribute("data-post-onboarding-action-completed", "true"),
      ]);
    });
  }

  @step("Expect the finish-onboarding entry point for $0")
  async expectFinishOnboardingEntry(device: DeviceModelId) {
    await this.expectDialogHidden();
    if (!hasFinishOnboardingWidget(device)) {
      await this.expectWidgetHidden();
      return;
    }
    await this.openDialogFromWidget();
    await this.expectActions();
  }

  @step("Expect the finish-onboarding dialog to list the post-onboarding actions")
  async expectActions() {
    await expect(this.finishOnboardingDialog).toBeVisible();
    await this.softExpect(
      async soft => {
        await soft
          .poll(() =>
            this.actionRows.evaluateAll(rows =>
              rows.map(row => row.getAttribute("data-post-onboarding-action-id")),
            ),
          )
          .toEqual(POST_ONBOARDING_ACTIONS);
      },
      { timeout: TIMEOUT.large },
    );
    await this.expectActionCompleted(PostOnboardingActionId.deviceOnboarded);
  }

  @step("Click post-onboarding action $0")
  async clickAction(actionId: string) {
    await this.actionRow(actionId).click();
    await expect(this.finishOnboardingDialog).toBeHidden();
    await expect(this.completeMockActionButton).toBeVisible();
  }

  @step("Complete mock post-onboarding action")
  async completeMockAction() {
    await this.completeMockActionButton.click();
    await expect(this.sideDrawer).toBeHidden();
  }
}
