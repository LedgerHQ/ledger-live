import pages from "@e2e-mobile/pages/pages";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";

const deviceTags = ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"];

describe("Deeplinks", () => {
  const account = Account.ETH_2;

  before(async () => {
    await InitializationManager.initialize({
      speculosApp: account.currency.speculosApp,
      cliCommands: [liveDataCommand(account)],
    });

    await pages.mainNavigation.waitForWallet40Ready();
  });

  it("Open the account page from a deeplink", async () => {
    await setTeamOwner(Team.WALLET_XP);
    await addTmsLinks(["B2CQA-1837"]);
    await addTestTags([...deviceTags, "@smoke"]);

    await pages.assetAccounts.openViaDeeplink();
    await pages.accounts.waitForAccountsPageToLoad();
    await pages.account.expectAccountName(account.accountName);
  });
});
