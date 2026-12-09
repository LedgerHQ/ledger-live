import { ApplicationOptions } from "@e2e/page/index";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import type { TestMetaOptions } from "@e2e/models/testOptions";
import { liveDataOnEachApp } from "@e2e/utils/seedAccounts";

async function beforeAllFunction(options: ApplicationOptions) {
  await app.init({
    speculosApp: options.speculosApp,
    cliCommands: options.cliCommands,
    cliCommandsOnApp: options.cliCommandsOnApp,
    speculosForSetupOnly: true,
  });
  await app.mainNavigation.waitForWallet40Ready();
}

export function runPortfolioChartsAndAssetsTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  describe("Portfolio", () => {
    beforeAll(async () => {
      await beforeAllFunction({
        cliCommandsOnApp: liveDataOnEachApp([
          Account.ETH_1,
          Account.BTC_NATIVE_SEGWIT_1,
          Account.POL_1,
        ]),
      });
    });

    setTeamOwner(Team.WALLET_XP);
    tmsLinks.forEach(link => $TmsLink(link));
    tags.forEach(tag => $Tag(tag));
    it("Charts and assets section are displayed after adding accounts", async () => {
      await app.mainNavigation.openPortfolioViaDeeplink();
      await app.portfolio.checkQuickActionButtonsVisibility();
      await app.portfolio.checkAssetAllocationSection();
    });
  });
}
