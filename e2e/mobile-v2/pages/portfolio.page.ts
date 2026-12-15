import { byId, byIdMatching } from "@e2e-mobile/components/ElementHandle";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { step } from "@wdio/allure-reporter";
export class PortfolioPage {
  // components
  private readonly screen = byIdMatching(/portfolio-screen|PortfolioReadOnlyItems/);
  private readonly accountsList = byId("PortfolioAccountsList");
  private readonly emptyPortfolioList = byId("PortfolioEmptyList");
  private readonly cryptoAddressesAddAccountCta = byId("crypto-addresses-add-account-cta");
  private readonly cryptoAddressesButton = byId("crypto-addresses-button");
  private readonly cryptoAddressesList = byId("CryptoAddressesList");
  private readonly cryptoAddressItem = (currencyId: string) =>
    byId(`crypto-address-item-${currencyId}`);

  // steps
  async waitForPageToLoad() {
    await step("Wait for Portfolio page to load", async () => {
      await this.screen.waitVisible();
    });
  }

  async addAccount() {
    await step("Click on Add account button in portfolio", async () => {
      await this.cryptoAddressesAddAccountCta.revealForTap(this.emptyPortfolioList);
      await this.cryptoAddressesAddAccountCta.tap();
    });
  }

  async goToAccounts(currencyId: string) {
    await step(`Go to ${currencyId} accounts from portfolio`, async () => {
      await this.openCryptoAddresses();
      await this.cryptoAddressItem(currencyId).scrollTo(this.cryptoAddressesList);
      await this.cryptoAddressItem(currencyId).tap();
    });
  }

  async openCryptoAddresses() {
    await step("Open Crypto Addresses from portfolio", async () => {
      await this.accountsList.waitVisible(TIMEOUT.medium);
      await this.cryptoAddressesButton.revealForTap(this.accountsList);
      await this.cryptoAddressesButton.tap();
      // iOS reports this list container as not displayed even when it is on screen
      await this.cryptoAddressesList.waitExist();
    });
  }
}
