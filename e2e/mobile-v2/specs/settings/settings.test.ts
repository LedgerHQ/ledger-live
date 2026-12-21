import pages from "@e2e-mobile/pages/pages";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { AppInfos } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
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

async function initPasswordTest() {
  await InitializationManager.initialize({
    speculosApp: AppInfos.ETHEREUM,
    cliCommands: [liveDataCommand(Account.ETH_1)],
  });
  await pages.mainNavigation.waitForWallet40Ready();
}

export function runPasswordUnlockTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  const CORRECT_PASSWORD = "passWORD$123!";

  describe("Settings", () => {
    before(async () => {
      await initPasswordTest();
      await pages.mainNavigation.navigateToSettings();
      await pages.settings.navigateToSecuritySettings();
      await pages.settingsGeneral.setupPasswordAndLock(CORRECT_PASSWORD);
      await pages.passwordEntry.expectLock();
    });

    it("Unlock the app - correct password", async () => {
      await setTeamOwner(Team.WALLET_XP);
      await addTmsLinks(tmsLinks);
      await addTestTags(tags);

      await pages.passwordEntry.enterPassword(CORRECT_PASSWORD);
      await pages.passwordEntry.login();
      await pages.passwordEntry.expectNoLock();
      await pages.settingsGeneral.expectPreferredCurrencyButton();
    });
  });
}
