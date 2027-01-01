import { Page } from "@playwright/test";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Account, AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Dialog } from "tests/component/dialog.component";
import { ModularAssetDialog } from "tests/page/dialog/modular.asset.dialog";
import { ModularNetworkDialog } from "tests/page/dialog/modular.network.dialog";
import { ModularAccountDialog } from "tests/page/dialog/modular.account.dialog";
import { ModularScanAccountsDrawer } from "tests/page/drawer/modular.scan.accounts.drawer";

export class ModularDialog extends Dialog {
  protected assetDialog: ModularAssetDialog;
  protected networkDialog: ModularNetworkDialog;
  protected accountDialog: ModularAccountDialog;
  protected scanAccountsDrawer: ModularScanAccountsDrawer;

  constructor(page: Page) {
    super(page);
    this.assetDialog = new ModularAssetDialog(page);
    this.networkDialog = new ModularNetworkDialog(page);
    this.accountDialog = new ModularAccountDialog(page);
    this.scanAccountsDrawer = new ModularScanAccountsDrawer(page);
  }

  // Asset selector
  async validateItems() {
    return await this.validateAssetsDialogItems();
  }

  async checkAssetSelectionVisible() {
    return await this.assetDialog.checkAssetSelectionVisible();
  }

  async selectAsset(currency: Currency) {
    return await this.selectAssetByTicker(currency);
  }

  async selectAccount(account: AccountType) {
    return await this.selectAccountByName(account);
  }

  async clickOnAddAnExistingAccount() {
    return await this.clickOnAddAnExistingAccountButton();
  }

  // ===== Original methods (kept for backward compatibility) =====
  async validateAssetsDialogItems() {
    return await this.assetDialog.validateAssetDialogItems();
  }

  async selectAssetByTicker(currency: Currency, searchTerm?: string) {
    return await this.assetDialog.selectAssetByTicker(currency, searchTerm);
  }

  async checkAssetAmountIsDiscreet(ticker: string) {
    return await this.assetDialog.checkAssetAmountIsDiscreet(ticker);
  }

  async checkAssetAmountsAreDiscreet(tickers: string[]) {
    return await this.assetDialog.checkAssetAmountsAreDiscreet(tickers);
  }

  async selectNetwork(currency: Currency, networkIndex: number = 0) {
    if (await this.isNetworkDialogVisible()) {
      await this.networkDialog.selectNetwork(currency, networkIndex);
    }
  }

  async isNetworkDialogVisible(): Promise<boolean> {
    return await this.networkDialog.isNetworkDialogVisible();
  }

  async waitForNetworkDialogVisible(timeout?: number): Promise<boolean> {
    return await this.networkDialog.waitForNetworkDialogVisible(timeout);
  }

  async waitForAccountSelectionVisible(timeout?: number): Promise<boolean> {
    return await this.accountDialog.waitForAccountSelectionVisible(timeout);
  }

  async selectAccountByName(account: AccountType) {
    return await this.accountDialog.selectAccountByName(account);
  }

  async selectAccountRow(account: Account) {
    return await this.accountDialog.selectAccountRow(account);
  }

  async clickOnAddAnExistingAccountButton() {
    return await this.accountDialog.clickOnAddAnExistingAccountButton();
  }
}
