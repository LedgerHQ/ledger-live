import { byId, byIdMatching, byText } from "@e2e-mobile/components/ElementHandle";
import { AccountDetailPage } from "@e2e-mobile/pages/accounts/account-detail.page";
import { openDeeplink } from "@e2e-mobile/utils/DeeplinkUtils";
import { isFeatureEnabled, isFeatureEnabledForCurrency } from "@e2e-mobile/utils/featureFlags";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { step } from "@wdio/allure-reporter";

export class AccountPage {
  // components
  private readonly accountDetail = new AccountDetailPage();
  private readonly accountsList = byId("CryptoAddressesList");
  private readonly accountTitle = (name: string) => byText(name);
  private readonly accountSettingsButton = byId("account-settings-button");
  private readonly accountDeleteRow = byId("account-settings-delete-row");
  private readonly accountDeleteConfirm = byId("delete-account-confirmation-button");
  private readonly accountScreenScrollView = byId("account-screen-scrollView");
  private readonly receiveButton = byId("account-quick-action-button-receive");
  private readonly sendButton = byId("account-quick-action-button-send");
  private readonly expandTokenListButton = byId("enabled-account-expand-token-list");
  private readonly subAccountRow = (ticker: string) => byId(`subAccount-row-name-${ticker}`);
  private readonly firstSubAccountRow = byIdMatching(/^subAccount-row-name-.*/).first;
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

  async navigateToTokenInAccount(subAccount: Account) {
    await step(`Navigate to token in account ${subAccount.accountName}`, async () => {
      const row = this.subAccountRow(subAccount.currency.ticker);
      await this.accountScreenScrollView.waitVisible();
      // ElementHandle.scrollTo never scrolls back, so stop above a folded list's button
      await this.firstSubAccountRow.scrollTo(this.accountScreenScrollView);
      if (!(await row.isExisting())) {
        await this.expandTokenListButton.tap({ scrollIn: this.accountScreenScrollView });
      }
      await row.scrollTo(this.accountScreenScrollView);
      await row.tap();
      await row.waitNotExist();
    });
  }

  async tapSend() {
    await step("Tap on send button", async () => {
      await this.sendButton.tap({ scrollIn: this.accountScreenScrollView });
    });
  }

  async navigateToSendScreen(account: Account) {
    const mainAccount = account.parentAccount ?? account;
    await step(`Open Send for ${account.accountName}`, async () => {
      await this.openViaDeeplink();
      await this.goToAccountByName(mainAccount.accountName);
      await this.tapSendOf(account);
    });
  }

  async tapSendOf(account: Account) {
    await step(`Tap on send for ${account.accountName}`, async () => {
      const mainAccount = account.parentAccount ?? account;
      if (isFeatureEnabledForCurrency("accountDetail", mainAccount.currency.id)) {
        const expectsAssetPicker = account.parentAccount !== undefined;
        await this.accountDetail.tapSend(account.currency.id, expectsAssetPicker);
        return;
      }
      if (account.parentAccount) {
        await this.navigateToTokenInAccount(account);
      }
      await this.tapSend();
    });
  }

  async tapReceive(currencyId: string) {
    await step("Tap on receive button", async () => {
      if (isFeatureEnabledForCurrency("accountDetail", currencyId)) {
        await this.accountDetail.tapReceive();
        return;
      }
      await this.receiveButton.tap({ scrollIn: this.accountScreenScrollView });
    });
  }

  async openAccountSettings() {
    await step("Open account settings", async () => {
      if (isFeatureEnabled("accountDetail")) {
        await this.accountDetail.openSettings();
        return;
      }
      await this.accountSettingsButton.tap();
    });
  }

  async openAccountAdvancedLogs() {
    await step("Open account advanced logs", async () => {
      if (isFeatureEnabled("accountDetail")) {
        await this.accountDetail.openAdvancedLogs();
        return;
      }
      await this.accountAdvancedLogRow.tap();
    });
  }

  async selectAccountDelete() {
    await step("Select account deletion", async () => {
      if (isFeatureEnabled("accountDetail")) {
        await this.accountDetail.selectDelete();
        return;
      }
      await this.accountDeleteRow.tap();
    });
  }

  async confirmAccountDelete() {
    await step("Confirm account deletion", async () => {
      if (isFeatureEnabled("accountDetail")) {
        await this.accountDetail.confirmDelete();
        return;
      }
      await this.accountDeleteConfirm.tap();
    });
  }

  async expectOperationHistoryVisible(accountId: string) {
    await step(`Expect operation history to be visible ${accountId}`, async () => {
      if (isFeatureEnabled("accountDetail")) {
        await this.accountDetail.expectOperationHistoryVisible();
        return;
      }
      await this.anyOperationRow.first.scrollTo(this.accountScreenScrollView);
      await this.operationHistorySection(accountId).expectExist();
      await this.anyOperationRow.first.expectVisible();
    });
  }

  async expectAccountBalanceVisible(accountId: string) {
    await step(`Expect account balance to be visible ${accountId}`, async () => {
      if (isFeatureEnabled("accountDetail")) {
        await this.accountDetail.expectBalanceVisible();
        return;
      }
      await this.accountGraph(accountId).expectVisible();
      await this.accountBalance(accountId).expectVisible();
    });
  }

  async expectAddressIndex(indexNumber: number) {
    await step(`Expect address index ${indexNumber}`, async () => {
      await this.openAccountSettings();
      await this.openAccountAdvancedLogs();
      if (isFeatureEnabled("accountDetail")) {
        await this.accountDetail.expectAdvancedLogsIndex(indexNumber);
        return;
      }
      await this.accountAdvancedLogs.expectJsonProperty("index", indexNumber);
    });
  }
}
