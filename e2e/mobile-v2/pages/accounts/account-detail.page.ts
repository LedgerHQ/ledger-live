import { byId } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";
import { TransferDrawer } from "@e2e-mobile/pages/transfer.drawer";
import { NewSendFlowPage } from "@e2e-mobile/pages/new-send-flow.page";

/** The account screen shown when the `accountDetail` flag is on. */
export class AccountDetailPage {
  private readonly scrollView = byId("account-detail-scroll-view");
  private readonly heroBalance = byId("account-detail-hero-balance");
  private readonly transactions = byId("account-detail-transactions");
  private readonly anyOperationRow = byId("operations-list-item");
  private readonly settingsButton = byId("account-detail-settings-button");
  private readonly settingsMenu = byId("account-settings-menu");
  private readonly advancedLogsRow = byId("account-settings-advanced-logs");
  private readonly advancedLogsJson = byId("account-settings-advanced-logs-json");
  private readonly removeAccountRow = byId("account-settings-remove-account");
  private readonly removeConfirmButton = byId("account-settings-remove-confirm");
  private readonly transferDrawer = new TransferDrawer();
  private readonly newSend = new NewSendFlowPage();
  private readonly heroAction = (action: string) => byId(`account-detail-hero-actions-${action}`);

  async expectBalanceVisible() {
    await step("Expect account balance to be visible", async () => {
      await this.heroBalance.expectVisible();
    });
  }

  async scrollToTransactions() {
    await step("Scroll to operation history", async () => {
      await this.anyOperationRow.first.scrollTo(this.scrollView);
    });
  }

  async expectOperationHistoryVisible() {
    await step("Expect operation history to be visible", async () => {
      await this.scrollToTransactions();
      await this.transactions.expectExist();
      await this.anyOperationRow.first.expectVisible();
    });
  }

  async tapReceive() {
    await step("Tap on receive", async () => {
      await this.heroAction("transfer").tap();
      await this.transferDrawer.tapReceive();
    });
  }

  async tapSend(currencyId: string, isToken: boolean) {
    await step("Tap on send", async () => {
      await this.heroAction("transfer").tap();
      await this.transferDrawer.tapSend();
      if (isToken || (await this.sendOpensAssetPicker())) {
        await this.transferDrawer.pickAsset(currencyId);
      }
    });
  }

  private async sendOpensAssetPicker() {
    const destination = await driver.waitUntil(
      async () => {
        if (await this.transferDrawer.isAssetPickerVisible()) return "asset-picker";
        if (await this.newSend.isFirstStepVisible()) return "send";
        return false;
      },
      { timeoutMsg: "Send opened neither the asset picker nor the first Send screen" },
    );
    return destination === "asset-picker";
  }

  async openSettings() {
    await step("Open account settings", async () => {
      await this.settingsButton.tap();
      await this.settingsMenu.waitVisible();
    });
  }

  async openAdvancedLogs() {
    await step("Open account advanced logs", async () => {
      await this.advancedLogsRow.tap();
    });
  }

  async selectDelete() {
    await step("Select account deletion", async () => {
      await this.removeAccountRow.tap();
    });
  }

  async confirmDelete() {
    await step("Confirm account deletion", async () => {
      await this.removeConfirmButton.tap();
    });
  }

  async expectAdvancedLogsIndex(indexNumber: number) {
    await step(`Expect advanced logs index ${indexNumber}`, async () => {
      await this.advancedLogsJson.expectJsonProperty("index", indexNumber);
    });
  }
}
