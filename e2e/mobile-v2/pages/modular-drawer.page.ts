import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import type { CurrencyType } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { step } from "@wdio/allure-reporter";
import { byId, byIdMatching } from "@e2e-mobile/components/ElementHandle";

export class ModularDrawerPage {
  // components
  private readonly searchBar = byId("modular-drawer-search-input");
  private readonly modularFlowView = byId("modular-drawer-flow-view");
  private readonly accountItem = byId("account-item");
  private readonly drawerCloseButton = byId("bottom-sheet-header-close-button");
  private readonly drawerBackButton = byId("bottom-sheet-header-back-button");
  private readonly accountItemName = (name: string) => byId(`account-item-name-${name}`);
  /** The meta id row is unique; the ticker row is not for shared tickers. */
  private readonly assetItemMeta = (metaCurrencyId: string) =>
    byId(`asset-item-meta-${metaCurrencyId}`);

  // dynamic components
  public getAssetItemByTicker(ticker: string) {
    return byIdMatching(new RegExp(`asset-item-${ticker}`, "i"));
  }

  public getNetworkItemIdMAD(networkId: string) {
    return byIdMatching(new RegExp(`network-item-${networkId}`, "i"));
  }

  // steps
  async performSearchByTicker(ticker: string) {
    await step(`Perform search in modular drawer with ticker: ${ticker}`, async () => {
      await this.searchBar.replaceText(ticker);

      // wait for search result to be displayed and stable
      await driver.waitUntil(
        async () => {
          let isExisting = false;
          for (let count = 0; count < 3; count++) {
            isExisting = await this.getAssetItemByTicker(ticker).first.isExisting();
            if (!isExisting) break;
            // oxlint-disable-next-line wdio/no-pause - wait for stable results
            await driver.pause(250);
          }
          return isExisting;
        },
        {
          timeoutMsg: `Asset item with ticker ${ticker} not found after ${driver.options.waitforTimeout}ms`,
        },
      );
    });
  }

  async selectCurrency(currency: CurrencyType): Promise<void> {
    const { ticker, metaCurrencyId } = currency;
    await step(`Select currency in modular drawer ${ticker} ${metaCurrencyId ?? ""}`, async () => {
      await this.performSearchByTicker(ticker);
      const assetItem = metaCurrencyId
        ? this.assetItemMeta(metaCurrencyId)
        : this.getAssetItemByTicker(ticker).first;
      await assetItem.tap();
    });
  }

  async selectCurrencyByTicker(ticker: string): Promise<void> {
    await step(`Select currency with ticker ${ticker} in modular drawer`, async () => {
      await this.getAssetItemByTicker(ticker).first.tap();
    });
  }

  async selectNetworkIfAsked(networkName: string): Promise<void> {
    await step(`Select network if asked: ${networkName}`, async () => {
      const isNetworkSelection = await this.getNetworkItemIdMAD(networkName)
        .waitExist(TIMEOUT.small)
        .then(() => true)
        .catch(() => false);

      if (isNetworkSelection) {
        await this.selectNetwork(networkName);
      }
    });
  }

  async selectNetwork(networkName: string): Promise<void> {
    await step(`Select network in modular drawer: ${networkName}`, async () => {
      await this.getNetworkItemIdMAD(networkName).tap();
    });
  }

  async selectAccount(accountName: string): Promise<void> {
    await step(`Select account ${accountName} in modular drawer`, async () => {
      await this.accountItemName(accountName).tap();
    });
  }

  async expectNumberOfAccounts(expectedCount: number) {
    await step(`Expect ${expectedCount} accounts in modular drawer`, async () => {
      await this.accountItem.expectCount(expectedCount);
    });
  }

  async expectAccountNames(accounts: string[]): Promise<void> {
    await step(`Expect account names ${accounts.join(", ")} in modular drawer`, async () => {
      for (const account of accounts) {
        await this.accountItemName(account).expectVisible();
      }
    });
  }

  async tapDrawerBackButton() {
    await step("Tap the modular drawer back button", async () => {
      await this.drawerBackButton.tap();
    });
  }

  async tapDrawerCloseButton(options?: { onlyIfVisible: boolean }) {
    await step("Close the modular drawer", async () => {
      if (options?.onlyIfVisible && !(await this.drawerCloseButton.isVisible())) {
        return;
      }
      await this.drawerCloseButton.tap();
    });
  }

  async selectFirstAccount() {
    await step("Select first account in modular drawer", async () => {
      await this.accountItem.first.tap();
    });
  }

  async selectAsset(account: Account): Promise<void> {
    await step(`Select currency in modular drawer: ${account.currency.ticker}`, async () => {
      await this.performSearchByTicker(account.currency.ticker);
      await this.selectCurrencyByTicker(account.currency.ticker);
      const networkName = this.getNetworkNameForAccount(account);
      await this.selectNetworkIfAsked(networkName);
      await this.selectFirstAccount();
      await this.modularFlowView.waitNotExist();
    });
  }

  // functions
  getNetworkNameForAccount(account: Account): string {
    return account?.parentAccount === undefined
      ? account.currency.speculosApp.name
      : account?.parentAccount?.currency.name;
  }
}
