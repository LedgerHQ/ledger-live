import { byId, byIdMatching, byText } from "@e2e-mobile/components/ElementHandle";
import { openDeeplink } from "@e2e-mobile/utils/DeeplinkUtils";
import { step } from "@wdio/allure-reporter";

export class AccountPage {
  // components
  private readonly accountsList = byId("CryptoAddressesList");
  private readonly accountTitle = (name: string) => byText(name);
  private readonly accountSettingsButton = byId("account-settings-button");
  private readonly accountDeleteRow = byId("account-settings-delete-row");
  private readonly accountDeleteConfirm = byId("delete-account-confirmation-button");
  private readonly accountScreenScrollView = byId("account-screen-scrollView");
  private readonly accountAdvancedLogRow = byId("account-advanced-log-row");
  private readonly accountAdvancedLogs = byId("account-advanced-logs");
  private readonly anyOperationRow = byIdMatching(/operation-row-.*/);
  private readonly accountGraph = (accountId: string) => byId(`account-graph-${accountId}`);
  private readonly accountBalance = (accountId: string) => byId(`account-balance-${accountId}`);
  private readonly operationHistorySection = (accountId: string) =>
    byId(`operations-history-${accountId}`);

  // steps
  async openViaDeeplink() {
    await step("Open accounts list via deeplink", async () => {
      await openDeeplink("account");
      await this.accountsList.waitVisible();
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
      await this.accountTitle(name).tap();
    });
  }

  async openAccountSettings() {
    await step("Open account settings", async () => {
      await this.accountSettingsButton.tap();
    });
  }

  async openAccountAdvancedLogs() {
    await step("Open account advanced logs", async () => {
      await this.accountAdvancedLogRow.tap();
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

  async expectOperationHistoryVisible(accountId: string) {
    await step(`Expect operation history to be visible ${accountId}`, async () => {
      await this.anyOperationRow.first.scrollTo(this.accountScreenScrollView);
      await this.operationHistorySection(accountId).waitExist();
      await this.anyOperationRow.first.expectVisible();
    });
  }

  async expectAccountBalanceVisible(accountId: string) {
    await step(`Expect account balance to be visible ${accountId}`, async () => {
      await this.accountGraph(accountId).expectVisible();
      await this.accountBalance(accountId).expectVisible();
    });
  }

  async expectAddressIndex(indexNumber: number) {
    await step(`Expect address index ${indexNumber}`, async () => {
      await this.openAccountSettings();
      await this.openAccountAdvancedLogs();
      const advancedLogsText = await this.accountAdvancedLogs.getText();
      const advancedLogsJson: unknown = advancedLogsText ? JSON.parse(advancedLogsText) : null;
      expect(advancedLogsJson).toHaveProperty("index", indexNumber);
    });
  }
}
