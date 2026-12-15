import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";

import type { TestMetaOptions } from "@e2e/models/testOptions";

export function runBuyNowRedirectTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;

  setTeamOwner(Team.MY_LEDGER_ONBOARDING);
  describe("My Ledger", () => {
    beforeAll(async () => {
      await app.init({ userdata: "skip-onboarding" });
      await app.mainNavigation.waitForWallet40Ready();
    });

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it("Buy now opens the Ledger shop", async () => {
      await app.manager.openViaDeeplink();
      await app.manager.expectManagerPage();
      await app.manager.tapBuyNow();
      await app.purchaseDevice.expectScreenVisible();
      await app.purchaseDevice.expectShopLoaded();
    });
  });
}
