import pages from "@e2e-mobile/pages/pages";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import type { AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";

type DeleteAccountTestOptions = {
  account: AccountType;
  tmsLinks: string[];
  tags: string[];
};

export function runDeleteAccountTest(options: DeleteAccountTestOptions) {
  const { account, tmsLinks, tags } = options;

  describe("Delete account", () => {
    before(async () => {
      await InitializationManager.initialize({
        speculosApp: account.currency.speculosApp,
        cliCommands: [liveDataCommand(account)],
        speculosForSetupOnly: true,
      });
      await pages.mainNavigation.waitForWallet40Ready();
    });

    it(`[${account.currency.testLabel}] - Delete account`, async () => {
      await setTeamOwner(Team.WALLET_XP);
      await addTmsLinks(tmsLinks);
      await addTestTags(tags);

      await pages.account.openViaDeeplink();
      await pages.account.expectAccountName(account.accountName);
      await pages.account.goToAccountByName(account.accountName);
      await pages.account.openAccountSettings();
      await pages.account.selectAccountDelete();
      await pages.account.confirmAccountDelete();
      await pages.accounts.openViaDeeplink();
      await pages.accounts.expectNoAccount();
    });
  });
}
