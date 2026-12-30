import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { describeIfNanoSSupports } from "@e2e/helpers/commonHelpers";
import { FF_LEDGER_SYNC_DISABLED } from "@e2e/utils/featureFlagUtils";

const tmsLinks = ["B2CQA-4450", "B2CQA-4451", "B2CQA-4452"];
const tags = ["@NanoSP", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@aleo", "@family-aleo"];

describeIfNanoSSupports(Currency.ALEO.id)("Add account", () => {
  beforeAll(async () => {
    await app.init({
      speculosApp: Currency.ALEO.speculosApp,
      featureFlags: {
        currencyAleo: { enabled: true },
        ...FF_LEDGER_SYNC_DISABLED,
      },
    });
    await app.mainNavigation.waitForWallet40Ready();
  });

  setTeamOwner(Team.BST, { folder: TestFolder.ACCOUNTS });
  tmsLinks.forEach(link => $TmsLink(link));
  tags.forEach(tag => $Tag(tag));

  it(`[${Currency.ALEO.testLabel}] - Add account`, async () => {
    await app.portfolio.addAccount();
    await app.modularDrawer.selectCurrencyByTicker(Currency.ALEO.ticker);
    await app.modularDrawer.selectNetworkIfAsked(Currency.ALEO.name);

    await app.addAccount.allowAleoViewKey();

    await app.addAccount.addAccountAtIndex({
      currencyName: `${Currency.ALEO.name} 1`,
      currencyId: Currency.ALEO.id,
      index: 0,
    });

    await app.addAccount.waitForAleoViewKeyApproveScreen();

    await app.speculos.shareViewKey();
    await app.addAccount.tapCloseAddAccountCta();

    await app.portfolio.goToAccounts(Currency.ALEO.id);
    await app.assetAccountsPage.waitForAccountPageToLoad({
      assetName: Currency.ALEO.name,
      inCryptoAddressesList: true,
    });
  });
});
