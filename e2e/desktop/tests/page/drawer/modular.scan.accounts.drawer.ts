import { Drawer } from "tests/component/drawer.component";
import { step } from "tests/misc/reporters/step";
import { expect } from "@playwright/test";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

export class ModularScanAccountsDrawer extends Drawer {
  private confirmButton = this.page.getByRole("button", { name: "Confirm" });
  private continueButton = this.page.getByRole("button", { name: "Continue" });
  private allowButton = this.page.getByRole("button", { name: "Allow" });
  private shareViewKeyButton = this.page.getByRole("button", { name: "Share view key" });
  private closeDrawerButton = this.page
    .getByTestId("modular-drawer-screen-ACCOUNTS_ADDED")
    .getByRole("button", { name: "Close" });
  private deselectAllButton = this.page.getByText("Deselect all");
  private firstAccountRow = this.page.getByTestId(/^account-row-/).first();
  private successAddLabel = this.page.getByTestId("accounts-added-title");
  private viewKeyWarningStep = this.page.getByTestId("view-key-warning-step");
  private viewKeyConfirmationStep = this.page.getByTestId("view-key-confirmation-step");
  private readonly legacyScanTitle = this.page.getByTestId("scan-accounts-title");

  @step("Expect the legacy account scan")
  async expectLegacyScanVisible() {
    await expect(this.legacyScanTitle).toBeVisible({ timeout: TIMEOUT.xxxlarge });
  }

  @step("Click Confirm button on scan accounts drawer")
  private async clickConfirmButton() {
    await this.confirmButton.click();
  }

  @step("Click Continue button on scan accounts drawer")
  async clickContinueButton() {
    await this.continueButton.click();
  }

  @step("Click Allow button on scan accounts drawer")
  async clickAllowButton() {
    await this.allowButton.click();
  }

  @step("Click Share view key button on scan accounts drawer")
  private async clickShareViewKeyButton() {
    await this.shareViewKeyButton.click();
  }

  @step("Click Close button")
  async clickCloseButton() {
    await this.closeDrawerButton.click();
  }

  @step("Wait for view key warning step to be visible")
  async expectViewKeyWarningVisibility() {
    await this.viewKeyWarningStep.waitFor({ state: "visible" });
  }

  @step("Expect success step to be visible")
  async expectSuccessStepVisibility() {
    await expect(this.successAddLabel).toBeVisible();
  }

  @step("Select first account")
  async selectFirstAccount() {
    // The button appears once the device has scanned the accounts.
    await this.confirmButton.waitFor({ state: "visible", timeout: TIMEOUT.xxxlarge });
    if (await this.deselectAllButton.isVisible()) {
      await this.deselectAllButton.click();
      await this.firstAccountRow.click();
    }
    await this.clickConfirmButton();
    await this.expectSuccessStepVisibility();
  }

  @step("Select first account and go to the view key confirmation step")
  async selectFirstAccountAndGoToViewKeyConfirmation() {
    await this.shareViewKeyButton.waitFor({ state: "visible" });

    if (await this.deselectAllButton.isVisible()) {
      await this.deselectAllButton.click();
      await this.firstAccountRow.click();
    }

    await this.clickShareViewKeyButton();
    await expect(this.viewKeyConfirmationStep).toBeVisible();
  }
}
