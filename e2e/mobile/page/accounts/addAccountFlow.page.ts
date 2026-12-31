import { Step } from "jest-allure2-reporter/api";
import { byId } from "@e2e/helpers/elements/native";
import CommonPage from "@e2e/page/common.page";

// Full discovery on a fresh currency, dominated by the derivation scan.
const ACCOUNT_DISCOVERY_TIMEOUT = 240_000;

// The scan and the swipe hint animate forever: callers keep sync off until the success screen.
export default class AddAccountFlowPage extends CommonPage {
  private readonly selectionScreen = byId("add-account-selection");
  private readonly accountRows = byId("add-account-rows");
  private readonly continueButton = byId("enabled-add-account-continue");
  private readonly viewKeyApproval = byId("account-completion-scanning");
  private readonly addedAccountsList = byId("added-accounts-list");
  private readonly scanWarning = byId("add-account-warning");
  private readonly foundAccountRow = (index: number) => byId(/add-account-row-.*/, index);

  @Step("Check if the found accounts are listed")
  async isSelectionVisible() {
    return this.selectionScreen.isVisible();
  }

  @Step("Wait for the found accounts to be ready")
  async waitForAccountsReady() {
    await this.continueButton.waitVisible(ACCOUNT_DISCOVERY_TIMEOUT, this.scanWarning);
  }

  @Step("Keep only the first found account selected")
  async selectOnlyFirstAccount() {
    // Every found account starts selected.
    const count = await this.foundAccountRow(0).count();
    for (let index = 1; index < count; index++) {
      const row = this.foundAccountRow(index);
      await row.scrollTo(this.accountRows);
      await row.tap();
    }
  }

  @Step("Add the selected accounts")
  async confirmSelection() {
    await this.continueButton.tap();
  }

  @Step("Wait for the view key approval on the device")
  async waitForViewKeyApproval() {
    await this.viewKeyApproval.waitVisible();
  }

  @Step("Wait for the accounts to be added")
  async waitForAccountsAdded() {
    await this.addedAccountsList.waitVisible();
  }
}
