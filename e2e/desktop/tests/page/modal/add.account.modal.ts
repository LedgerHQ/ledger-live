import { expect } from "@playwright/test";
import { Modal } from "tests/component/modal.component";
import { step } from "tests/misc/reporters/step";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

export class AddAccountModal extends Modal {
  private selectAccount = this.page.locator("text=Choose a crypto asset"); // FIXME: I need an id
  readonly selectAccountInput = this.page.locator('[placeholder="Search"]'); // FIXME: I need an id
  readonly addAccountsButton = this.page.getByTestId("add-accounts-import-add-button");
  private deselectAllButton = this.page.getByText("Deselect all");
  private checkbox = this.page.getByTestId("accountRow-checkbox").first();
  private stopButton = this.page.getByTestId("add-accounts-import-stop-button");
  private doneButton = this.page.getByTestId("add-accounts-finish-close-button");
  private infoBox = this.page.getByTestId("add-token-infoBox");
  private addSubAccountButton = this.page.getByTestId("modal-continue-button");
  private successAddLabel = this.page.locator("text=/Account(s)? added successfully/");
  private selectAccountInList = (Currency: Currency) =>
    this.page.getByRole("option", {
      name: `${Currency.name} (${Currency.ticker})`,
      exact: true,
    });
  private selectTokenNetwork = (SubAccount: Account) =>
    this.page
      .getByRole("option", {
        name: `${SubAccount.currency.name} (${SubAccount.currency.ticker}) ${SubAccount.currency.speculosApp.name}`,
      })
      .locator("span");

  @step("Select token")
  async selectToken(SubAccount: Account) {
    await this.selectAccount.click();
    await this.selectAccountInput.fill(SubAccount.currency.name);
    if (await this.selectTokenNetwork(SubAccount).isVisible()) {
      await this.selectTokenNetwork(SubAccount).click();
    } else {
      await this.selectSubAccountByScrolling(SubAccount);
      await this.dropdownOptions
        .locator(
          this.optionWithTextAndFollowingText({
            text: SubAccount.currency.ticker?.toUpperCase(),
            followingText: SubAccount.currency.speculosApp.name,
          }),
        )
        .click();
    }
    await expect(this.closeButton).toBeVisible();
    await expect(this.infoBox).toBeVisible();
    await this.addSubAccountButton.click();
  }

  @step("Select account by scrolling: {0}")
  async selectAccountByScrolling(Currency: Currency) {
    await this.scrollUntilOptionIsDisplayed({
      dropdown: this.dropdownOptionsList,
      element: this.selectAccountInList(Currency),
    });
    await this.selectAccountInList(Currency).isVisible();
  }

  @step("Select account by scrolling: {0}")
  async selectSubAccountByScrolling(SubAccount: Account) {
    await this.scrollUntilOptionIsDisplayed({
      dropdown: this.dropdownOptionsList,
      element: this.selectTokenNetwork(SubAccount),
    });
    await this.selectTokenNetwork(SubAccount).isVisible();
  }

  @step("Select currency $0")
  async select(currency: string) {
    await this.selectAccount.click();
    await this.selectAccountInput.fill(currency);
    await this.selectAccountInput.press("Enter");
    await this.page.mouse.move(0, 0);
  }

  @step("Select currency")
  async selectCurrency(currency: Currency) {
    await this.selectAccount.click();
    await this.selectAccountInput.fill(currency.name);
    if (await this.selectAccountInList(currency).isVisible()) {
      await this.selectAccountInList(currency).click();
    } else {
      await this.selectAccountByScrolling(currency);
      await this.dropdownOptions
        .locator(
          this.optionWithTextAndFollowingText({
            text: currency.ticker?.toUpperCase(),
            followingText: currency.speculosApp.name,
          }),
        )
        .click();
    }
    await expect(this.closeButton).toBeVisible();
    await this.continue();
    await this.waitForSync();
    await this.loadingSpinner.waitFor({ state: "hidden" });
  }

  @step("Click `Add Accounts` button")
  async addAccounts() {
    if (await this.deselectAllButton.isVisible()) {
      await this.deselectAllButton.click();
      await this.checkbox.click({ force: true });
    }
    await this.addAccountsButton.click();
    await expect(this.successAddLabel).toBeVisible();
  }

  @step("Click `Done` button")
  async done() {
    await this.doneButton.click();
  }

  @step("Wait for sync")
  async waitForSync() {
    await this.stopButton.waitFor({ state: "hidden" });
    await this.addAccountsButton.waitFor({ state: "visible" });
  }

  @step("Expect the Concordium onboarding modal")
  async expectConcordiumOnboardingVisible() {
    await expect(this.title).toHaveText("Add Concordium Account", { timeout: TIMEOUT.xxxlarge });
  }

  @step("Check that add account modal elements are visible")
  async expectModalVisibility() {
    expect(await this.title.textContent()).toBe("Add accounts");
    await expect(this.selectAccount).toBeVisible();
  }
}
