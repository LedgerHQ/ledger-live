import pages from "@e2e-mobile/pages/pages";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";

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
      await setTeamOwner(Team.WALLET_XP);
      await addTmsLinks(tmsLinks);
      await addTestTags(tags);

      await pages.mainNavigation.navigateToSettings();
      await pages.settings.navigateToHelpSettings();
      await pages.settingsHelp.clearExportedLogs();
      await pages.settingsHelp.clickOnExportLogsRow();
      await pages.settingsHelp.verifyLogsAreExported();
    });
  });
}
