import { step } from "@wdio/allure-reporter";
import { currencyParam, openDeeplink } from "@e2e-mobile/utils/DeeplinkUtils";

export class AssetAccountsPage {
  private readonly baseLink = "account";

  async openViaDeeplink(currencyLong?: string) {
    const suffix = currencyLong ? ` ${currencyLong}` : "";
    await step(`Open asset list via deeplink${suffix}`, async () => {
      if (!currencyLong) {
        await openDeeplink("crypto-addresses");
        return;
      }
      await openDeeplink(this.baseLink + currencyParam + currencyLong);
    });
  }
}
