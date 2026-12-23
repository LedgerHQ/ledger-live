import pages from "@e2e-mobile/pages/pages";
import { initReceiveApp } from "@e2e-mobile/specs/verifyAddress/receivePerTest/initReceiveApp";
import {
  closeReceive,
  expectReceiveAddress,
  newReceiveTmsLinks,
} from "@e2e-mobile/specs/verifyAddress/receivePerTest/receiveAddress";
import { addTestTags, addTmsLinks, setTeamOwner } from "@e2e-mobile/utils/AllureUtils";
import { isSmokeRun } from "@e2e-mobile/utils/TestFilter";
import { getAccountAddress } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";

const deviceTags = ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"];

// These three only read account state, so they can share one app instance.
describe("Receive - read-only flows", () => {
  before(initReceiveApp);
  beforeEach(() => pages.portfolio.openReceiveDrawer());

  afterEach(async () => {
    await pages.modularDrawer.tapDrawerCloseButton({ onlyIfVisible: true });
    await closeReceive();
  });

  (isSmokeRun() ? it.skip : it)("Receive - number of accounts per network", async () => {
    await setTeamOwner(Team.COIN_INTEGRATION, { folder: TestFolder.RECEIVE });
    await addTmsLinks(["B2CQA-1858", "B2CQA-1857"]);
    await addTestTags([...deviceTags, "@ethereum", "@family-evm"]);

    const { ticker, name } = Account.ETH_1.currency;
    await pages.modularDrawer.selectCurrencyByTicker(ticker);
    await pages.modularDrawer.selectNetwork(name);
    await pages.modularDrawer.expectNumberOfAccounts(3);
    await pages.modularDrawer.expectAccountNames([
      Account.ETH_1.accountName,
      Account.ETH_2.accountName,
      Account.ETH_3.accountName,
    ]);

    await pages.modularDrawer.tapDrawerBackButton();
    await pages.modularDrawer.selectNetwork(Currency.OP.name);
    await pages.modularDrawer.expectNumberOfAccounts(1);
    await pages.modularDrawer.expectAccountNames([Account.OP_1.accountName]);
  });

  (isSmokeRun() ? it.skip : it)(
    `[${Currency.XRP.testLabel}] - Receive - from an existing account`,
    async () => {
      await setTeamOwner(coinTeamOwner(Currency.XRP.id), { folder: TestFolder.RECEIVE });
      await addTmsLinks(["B2CQA-1859"]);
      await addTestTags([...deviceTags, "@ripple", "@family-xrp"]);

      await pages.modularDrawer.selectCurrencyByTicker(Currency.XRP.ticker);
      await pages.modularDrawer.selectAccount(Account.XRP_2.accountName);
      const { address } = Account.XRP_2;
      if (!address) throw new Error("XRP_2's address was not read during setup");
      await expectReceiveAddress({ account: Account.XRP_2, address });
    },
  );

  it(`[${Account.ETH_1.currency.testLabel}] - Receive - from an existing account`, async () => {
    await setTeamOwner(coinTeamOwner(Account.ETH_1.currency.id), { folder: TestFolder.RECEIVE });
    await addTmsLinks([
      "B2CQA-1860",
      ...newReceiveTmsLinks(Account.ETH_1.currency.id, "B2CQA-7009", "B2CQA-7012"),
    ]);
    await addTestTags([...deviceTags, "@smoke", "@ethereum", "@family-evm"]);

    await pages.modularDrawer.selectCurrencyByTicker(Account.ETH_1.currency.ticker);
    await pages.modularDrawer.selectNetwork(Account.ETH_1.currency.name);
    await pages.modularDrawer.selectAccount(Account.ETH_1.accountName);
    const address = await getAccountAddress(Account.ETH_1);
    await expectReceiveAddress({ account: Account.ETH_1, address });
  });
});
