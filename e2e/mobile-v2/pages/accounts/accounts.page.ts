import { byId } from "@e2e-mobile/components/ElementHandle";
import { openDeeplink } from "@e2e-mobile/utils/DeeplinkUtils";
import { step } from "@wdio/allure-reporter";

export class AccountsPage {
  // components
  private readonly cryptoAddressesList = byId("CryptoAddressesList");
  private readonly cryptoAddressesEmptyState = byId("crypto-addresses-empty-state");

  // steps
  async openViaDeeplink() {
    await step("Open crypto addresses via deeplink", async () => {
      await openDeeplink("crypto-addresses");
      await this.cryptoAddressesList.waitVisible();
    });
  }

  async expectNoAccount() {
    await step("Expect no accounts screen", async () => {
      await this.cryptoAddressesEmptyState.expectVisible();
    });
  }

  async waitForAccountsPageToLoad() {
    await step("Wait for accounts page to load", async () => {
      await this.cryptoAddressesList.waitVisible();
    });
  }
}
