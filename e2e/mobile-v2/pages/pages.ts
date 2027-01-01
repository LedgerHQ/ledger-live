import { SpeculosPage } from "@e2e-mobile/pages/speculos.page";
import { PortfolioPage } from "@e2e-mobile/pages/portfolio.page";
import { SwapPage } from "@e2e-mobile/pages/swap.page";
import { SwapLiveAppPage } from "@e2e-mobile/pages/swap-live-app.page";
import { ModularDrawerPage } from "@e2e-mobile/pages/modular-drawer.page";
import { MainNavigationPage } from "@e2e-mobile/pages/main-navigation.page";
import { SettingsPage } from "@e2e-mobile/pages/settings.page";
import { SettingsHelpPage } from "@e2e-mobile/pages/settings-help.page";
import { SettingsGeneralPage } from "@e2e-mobile/pages/settings-general.page";
import { NewSettingsPage } from "@e2e-mobile/pages/new-settings.page";
import { PasswordEntryPage } from "@e2e-mobile/pages/password-entry.page";
import { AppLockPage } from "@e2e-mobile/pages/app-lock.page";
import { AccountPage } from "@e2e-mobile/pages/accounts/account.page";
import { AccountsPage } from "@e2e-mobile/pages/accounts/accounts.page";
import { AddAccountDrawer } from "@e2e-mobile/pages/accounts/add-account.drawer";
import { AssetAccountsPage } from "@e2e-mobile/pages/accounts/asset-accounts.page";
import { ReceivePage } from "@e2e-mobile/pages/receive.page";
import { SendPage } from "@e2e-mobile/pages/send.page";
import { NewSendFlowPage } from "@e2e-mobile/pages/new-send-flow.page";
import { OperationDetailsPage } from "@e2e-mobile/pages/operation-details.page";

class Pages {
  private static readonly LAZY_INIT = <T>(PageClass: new () => T) => {
    let instance: T | null = null;
    return () => {
      instance ??= new PageClass();
      return instance;
    };
  };

  private readonly speculosPageInstance = Pages.LAZY_INIT(SpeculosPage);
  private readonly portfolioPageInstance = Pages.LAZY_INIT(PortfolioPage);
  private readonly swapPageInstance = Pages.LAZY_INIT(SwapPage);
  private readonly swapLiveAppPageInstance = Pages.LAZY_INIT(SwapLiveAppPage);
  private readonly modularDrawerInstance = Pages.LAZY_INIT(ModularDrawerPage);
  private readonly mainNavigationInstance = Pages.LAZY_INIT(MainNavigationPage);
  private readonly settingsInstance = Pages.LAZY_INIT(SettingsPage);
  private readonly settingsHelpInstance = Pages.LAZY_INIT(SettingsHelpPage);
  private readonly settingsGeneralInstance = Pages.LAZY_INIT(SettingsGeneralPage);
  private readonly newSettingsInstance = Pages.LAZY_INIT(NewSettingsPage);
  private readonly passwordEntryInstance = Pages.LAZY_INIT(PasswordEntryPage);
  private readonly appLockInstance = Pages.LAZY_INIT(AppLockPage);
  private readonly accountInstance = Pages.LAZY_INIT(AccountPage);
  private readonly accountsInstance = Pages.LAZY_INIT(AccountsPage);
  private readonly addAccountInstance = Pages.LAZY_INIT(AddAccountDrawer);
  private readonly assetAccountsInstance = Pages.LAZY_INIT(AssetAccountsPage);
  private readonly receiveInstance = Pages.LAZY_INIT(ReceivePage);
  private readonly sendInstance = Pages.LAZY_INIT(SendPage);
  private readonly newSendInstance = Pages.LAZY_INIT(NewSendFlowPage);
  private readonly operationDetailsInstance = Pages.LAZY_INIT(OperationDetailsPage);

  public get speculos() {
    return this.speculosPageInstance();
  }

  public get portfolio() {
    return this.portfolioPageInstance();
  }

  public get swap() {
    return this.swapPageInstance();
  }

  public get swapLiveApp() {
    return this.swapLiveAppPageInstance();
  }

  public get modularDrawer() {
    return this.modularDrawerInstance();
  }

  public get mainNavigation() {
    return this.mainNavigationInstance();
  }

  public get settings() {
    return this.settingsInstance();
  }

  public get settingsHelp() {
    return this.settingsHelpInstance();
  }

  public get settingsGeneral() {
    return this.settingsGeneralInstance();
  }

  public get newSettings() {
    return this.newSettingsInstance();
  }

  public get passwordEntry() {
    return this.passwordEntryInstance();
  }

  public get appLock() {
    return this.appLockInstance();
  }

  public get account() {
    return this.accountInstance();
  }

  public get accounts() {
    return this.accountsInstance();
  }

  public get addAccount() {
    return this.addAccountInstance();
  }

  public get assetAccounts() {
    return this.assetAccountsInstance();
  }

  public get receive() {
    return this.receiveInstance();
  }

  public get send() {
    return this.sendInstance();
  }

  public get newSend() {
    return this.newSendInstance();
  }

  public get operationDetails() {
    return this.operationDetailsInstance();
  }
}

export default new Pages();
