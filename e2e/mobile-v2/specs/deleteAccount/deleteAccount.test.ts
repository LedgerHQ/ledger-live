import pages from "@e2e-mobile/pages/pages";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import type { AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { addOwner, addTag, addTestId } from "@wdio/allure-reporter";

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
        cliCommandsOnApp: [{ app: account.currency.speculosApp, cmd: liveDataCommand(account) }],
      });
      await pages.mainNavigation.waitForWallet40Ready();
    });

    it(`[${account.currency.testLabel}] - Delete account`, async () => {
      await addOwner(Team.WALLET_XP);
      for (const tmsLink of tmsLinks) {
        await addTestId(tmsLink);
      }
      for (const tag of tags) {
        await addTag(tag);
      }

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
