import pages from "@e2e-mobile/pages/pages";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { addOwner, addTag, addTestId } from "@wdio/allure-reporter";

type TestMetaOptions = {
  tmsLinks: string[];
  tags: string[];
};

export function runUserCanExportLogsTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;

  describe("Settings", () => {
    before(async () => {
      await InitializationManager.initialize({});
      await pages.mainNavigation.waitForWallet40Ready();
    });

    it("Export logs", async () => {
      await addOwner(Team.WALLET_XP);
      for (const tmsLink of tmsLinks) {
        await addTestId(tmsLink);
      }
      for (const tag of tags) {
        await addTag(tag);
      }

      await pages.mainNavigation.navigateToSettings();
      await pages.settings.navigateToHelpSettings();
      await pages.settingsHelp.clearExportedLogs();
      await pages.settingsHelp.clickOnExportLogsRow();
      await pages.settingsHelp.verifyLogsAreExported();
    });
  });
}
