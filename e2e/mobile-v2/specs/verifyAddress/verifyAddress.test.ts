import pages from "@e2e-mobile/pages/pages";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import type { AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";

type VerifyAddressTestOptions = {
  account: AccountType;
  tmsLinks: string[];
  tags: string[];
};

async function verifyAddressOnNewReceiveFlow(account: AccountType) {
  await pages.receive.expectAddressShown();
  const displayedAddress = await pages.receive.getAddressDisplayed();
  await pages.receive.tapVerify();
  await pages.speculos.expectValidAddressDevice(account, displayedAddress);

  await pages.receive.expectAddressSecurelyDisplayed();
  await pages.receive.closeAddressSecurelyDisplayed();
  await pages.receive.expectAddress(displayedAddress);
}

export function runVerifyAddressTest(options: VerifyAddressTestOptions) {
  const { account, tmsLinks, tags } = options;

  describe("Receive", () => {
    before(async () => {
      await InitializationManager.initialize({
        speculosApp: account.currency.speculosApp,
        cliCommands: [liveDataCommand(account)],
      });
      await pages.mainNavigation.waitForWallet40Ready();
    });

    it(`[${account.currency.testLabel}] - Verify address`, async () => {
      await setTeamOwner(coinTeamOwner(account.currency.id), { folder: TestFolder.RECEIVE });
      await addTmsLinks(tmsLinks);
      await addTestTags(tags);

      const mainAccount = account.parentAccount ?? account;
      await pages.account.openViaDeeplink();
      await pages.account.goToAccountByName(account.accountName);
      await pages.account.tapReceive(mainAccount.currency.id);

      if (pages.receive.usesNewFlow(mainAccount.currency.id)) {
        await verifyAddressOnNewReceiveFlow(account);
        return;
      }

      await pages.receive.selectVerifyAddress();
      const displayedAddress = await pages.receive.getFreshAddressDisplayed();
      await pages.speculos.expectValidAddressDevice(account, displayedAddress);

      await pages.receive.expectReceivePageIsDisplayed({
        tickerName: account.currency.ticker,
        accountName: account.accountName,
      });

      await pages.receive.expectAddressIsCorrect(displayedAddress);
    });
  });
}
