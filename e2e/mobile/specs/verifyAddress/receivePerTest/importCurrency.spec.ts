import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { initReceiveApp } from "@e2e/specs/verifyAddress/receivePerTest/initReceiveApp";
import { expectReceiveAddress } from "@e2e/specs/verifyAddress/receivePerTest/receiveAddress";

const isSmokeTestRun = process.env.INPUTS_TEST_FILTER?.includes("@smoke");

setTeamOwner(Team.COIN_INTEGRATION, { folder: TestFolder.RECEIVE });
describe("Receive - import a currency", () => {
  beforeAll(initReceiveApp);
  beforeEach(() => app.portfolio.openReceiveDrawer());

  $TmsLink("B2CQA-650");
  (isSmokeTestRun ? it.skip : it)(`Receive - import a currency on a selected network`, async () => {
    await app.modularDrawer.selectCurrencyByTicker(Currency.MATIC.ticker);
    await app.modularDrawer.selectNetwork(Currency.MATIC.name);
    await app.modularDrawer.tapAddNewOrExistingAccountButtonMAD();

    await app.addAccount.addAccountAtIndex({
      currencyName: Account.POL_1.accountName,
      currencyId: Currency.MATIC.id,
      index: 0,
    });

    await expectReceiveAddress({ account: Account.POL_1 });
  });
});
