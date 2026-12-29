import { expect } from "@playwright/test";
import { Drawer } from "tests/component/drawer.component";
import { step } from "tests/misc/reporters/step";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

export class AddAccountFlowDrawer extends Drawer {
  private readonly selectionScreen = this.page.getByTestId("add-account-selection");
  private readonly continueButton = this.page.getByTestId("add-account-continue");
  private readonly accountRows = this.page.getByTestId(/^add-account-row-/);
  private readonly selectedRows = this.accountRows.and(this.page.locator("[aria-pressed='true']"));

  @step("Check if the found accounts of the new Add Account flow are visible")
  async isSelectionVisible() {
    return this.selectionScreen.isVisible();
  }

  @step("Expect the found accounts to be ready")
  async expectAccountsReady() {
    await expect(this.continueButton).toBeEnabled({ timeout: TIMEOUT.xxxlarge });
  }

  @step("Keep only the first found account selected")
  async selectOnlyFirstAccount() {
    await this.expectAccountsReady();
    for (let selected = await this.selectedRows.count(); selected > 1; selected--) {
      await this.selectedRows.last().click();
    }
    await expect(this.selectedRows).toHaveCount(1);
  }

  @step("Confirm the selected accounts")
  async confirmSelection() {
    await this.continueButton.click();
  }
}
