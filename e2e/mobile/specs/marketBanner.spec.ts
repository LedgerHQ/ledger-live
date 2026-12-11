import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { liveDataOnEachApp } from "@e2e/utils/seedAccounts";

const testConfig = {
  tmsLinks: [
    "B2CQA-4302",
    "B2CQA-4321",
    "B2CQA-4325",
    "B2CQA-4318",
    "B2CQA-4316",
    "B2CQA-4324",
    "B2CQA-4320",
    "B2CQA-4315",
  ],
  tags: ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"],
};

const CURRENCY = Currency.BTC;

setTeamOwner(Team.WALLET_XP);
describe("Market banner", () => {
  beforeAll(async () => {
    await app.init({
      cliCommandsOnApp: liveDataOnEachApp([Account.BTC_NATIVE_SEGWIT_1, Account.ETH_1]),
    });
    await app.mainNavigation.waitForWallet40Ready();
    await app.wallet40Drawers.closeWallet40BlockingDrawersIfVisible();
  });

  testConfig.tmsLinks.forEach(link => $TmsLink(link));
  testConfig.tags.forEach(tag => $Tag(tag));

  it(`[${CURRENCY.testLabel}] - Market banner elements, interactions and navigation`, async () => {
    await app.portfolio.expectMarketBannerVisible();

    await app.portfolio.expectFearAndGreedCardVisible();
    await app.portfolio.tapFearAndGreedCard();
    await app.portfolio.expectFearAndGreedTitleInDrawer();
    await app.portfolio.closeBottomSheet();

    await app.portfolio.tapMarketBannerTile(0);
    await app.market.expectAssetPageVisible();
    await app.market.leaveAssetPage();

    await app.portfolio.expectMarketBannerVisible();
    await app.portfolio.tapMarketBannerTitle();
    await app.market.expectMarketRowVisible(CURRENCY);
    await app.market.goBack();

    await app.portfolio.expectMarketBannerVisible();
    await app.portfolio.swipeMarketBannerToViewAll();
    await app.portfolio.tapMarketBannerViewAll();
    await app.market.expectMarketRowVisible(CURRENCY);

    await app.market.expectFiltersVisible();

    await app.market.openAssetPage(CURRENCY);
    await app.market.starFavoriteCoin();
    await app.market.backToAssetList();
    await app.market.filterStarredAsset();
    await app.market.expectMarketRowVisible(CURRENCY);
  });
});
