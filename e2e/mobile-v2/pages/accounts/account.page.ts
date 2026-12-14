import { byId, byText } from "@e2e-mobile/components/ElementHandle";
import { openDeeplink } from "@e2e-mobile/utils/DeeplinkUtils";
import { step } from "@wdio/allure-reporter";

export class AccountPage {
  // components
  private readonly accountsList = byId("CryptoAddressesList");
  private readonly accountTitle = (name: string) => byText(name);
  private readonly accountSettingsButton = byId("account-settings-button");
  private readonly accountDeleteRow = byId("account-settings-delete-row");
  private readonly accountDeleteConfirm = byId("delete-account-confirmation-button");

  // steps
  async openViaDeeplink() {
    await step("Open accounts list via deeplink", async () => {
      await openDeeplink("account");
      await this.accountsList.waitVisible();
      await this.accountsList.expectVisible();
    });
  }

  async expectAccountName(accountName: string) {
    await step(`Expect the account name ${accountName}`, async () => {
      const nameElement = this.accountTitle(accountName);
      await nameElement.scrollTo(this.accountsList);
      await nameElement.expectText(accountName);
    });
  }

  async goToAccountByName(name: string) {
    await step(`Go to the account with the name ${name}`, async () => {
      const nameElement = this.accountTitle(name);
      await nameElement.scrollTo(this.accountsList);
      const rowId = (await nameElement.getIdentifier()).replace("-name", "");
      await byId(rowId).tap();
    });
  }

  async openAccountSettings() {
    await step("Open account settings", async () => {
      await this.accountSettingsButton.tap();
    });
  }

  async selectAccountDelete() {
    await step("Select account deletion", async () => {
      await this.accountDeleteRow.tap();
    });
  }

  async confirmAccountDelete() {
    await step("Confirm account deletion", async () => {
      await this.accountDeleteConfirm.tap();
    });
  }
}
