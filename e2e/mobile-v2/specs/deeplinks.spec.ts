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
      featureFlags: {
        ptxSwapLiveAppMobile: {
          enabled: true,
          params: {
            manifest_id:
              process.env.PRODUCTION === "true" ? "swap-live-app-aws" : "swap-live-app-stg-aws",
          },
        },
      },
    });

    await pages.mainNavigation.waitForWallet40Ready();
  });

  beforeEach(async () => {
    // An open drawer can block deeplink navigation.
    await pages.modularDrawer.tapDrawerCloseButton({
      onlyIfVisible: true,
    });
  });

  it("Open the account page from a deeplink", async () => {
    await setTeamOwner(Team.WALLET_XP);
    await addTmsLinks(["B2CQA-1837"]);
    await addTestTags([...deviceTags, "@smoke"]);

    await pages.assetAccountsPage.openViaDeeplink();
    await pages.accounts.waitForAccountsPageToLoad();
  });
});