import { byId, byIdMatching } from "@e2e-mobile/components/ElementHandle";
import { withoutIdleWait } from "@e2e-mobile/utils/IdleWaitUtils";
import { step } from "@wdio/allure-reporter";

// Full discovery on a fresh currency, dominated by the derivation scan.
const ACCOUNT_DISCOVERY_TIMEOUT = 240_000;

const ACCOUNT_ITEM_ID_PREFIX = "account-item-";

type AccountAtIndexOptions = {
  currencyName: string;
  currencyId: string;
  index?: number;
};

type DiscoveredAccount = {
  currencyName: string;
  currencyId: string;
  accountId: string;
};

export class AddAccountDrawer {
  private readonly modalButton = byId("add-accounts-modal-add-button");
  private readonly deselectAllButton = byId("add-accounts-deselect-all");
  private readonly continueButton = byId("enabled-add-accounts-continue-button");
  private readonly closeWithConfirmationButton = byId("button-close-add-account");
  private readonly genericErrorModal = byId("generic-error-modal");
  private readonly accountItem = byIdMatching(new RegExp(`${ACCOUNT_ITEM_ID_PREFIX}.*(?<!-name)$`));
  private readonly accountOfCurrency = (currencyId: string) =>
    byIdMatching(new RegExp(`${ACCOUNT_ITEM_ID_PREFIX}js:2:${currencyId}:.*`));
  private readonly accountItemName = (accountId: string) =>
    byId(`${ACCOUNT_ITEM_ID_PREFIX}${accountId}-name`);

  async importWithYourLedger() {
    await step("Click on 'Import with your Ledger' button", async () => {
      await this.modalButton.tap();
    });
  }

  async waitAccountsDiscovery() {
    await step("Wait for accounts discovery", async () => {
      const outcome = await driver.waitUntil(
        async () => {
          if (await this.genericErrorModal.isVisible()) return "error-modal";
          if (await this.continueButton.isVisible()) return "discovered";
          return false;
        },
        {
          timeout: ACCOUNT_DISCOVERY_TIMEOUT,
          timeoutMsg: `Account discovery timed out after ${ACCOUNT_DISCOVERY_TIMEOUT}ms. Expected the continue button to show.`,
        },
      );
      if (outcome === "error-modal") {
        throw new Error(
          "Account discovery failed: Error modal detected (generic-error-modal). Check the app for error details.",
        );
      }
    });
  }

  async finishAccountsDiscovery() {
    await step("Finish account discovery", async () => {
      await this.continueButton.tap();
      await this.continueButton.waitNotExist();
    });
  }

  async getAccountIdAtIndex(index: number): Promise<string> {
    const identifier = await this.accountItem.atIndex(index).getIdentifier();
    return identifier.replace(ACCOUNT_ITEM_ID_PREFIX, "");
  }

  async expectAccountDiscovered({ currencyName, currencyId, accountId }: DiscoveredAccount) {
    await step(`Expect account discovered ${currencyName}`, async () => {
      await this.accountOfCurrency(currencyId).first.expectVisible();
      await this.accountItemName(accountId).expectText(currencyName);
    });
  }

  async tapCloseAddAccountCta() {
    await step("Close add account success screen", async () => {
      await this.closeWithConfirmationButton.tap();
    });
  }

  async addAccountAtIndex(options: AccountAtIndexOptions): Promise<string> {
    const { currencyName, currencyId, index = 0 } = options;
    return await step(`Add only discovered ${currencyName} account at index ${index}`, () =>
      withoutIdleWait(async () => {
        await this.waitAccountsDiscovery();
        const accountCount = await this.accountItem.count();
        // A lone discovered account arrives already selected, so tapping it would clear the selection
        // and disable Confirm. Only the multi-account case needs deselecting and then picking one.
        if (accountCount > 1) {
          await this.deselectAllButton.tap();
          await this.accountItem.atIndex(index).tap();
        }
        const accountId = await this.getAccountIdAtIndex(index);
        await this.expectAccountDiscovered({ currencyName, currencyId, accountId });
        await this.finishAccountsDiscovery();
        return accountId;
      }),
    );
  }
}
