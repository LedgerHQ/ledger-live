import { test } from "tests/fixtures/common";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { FF_ANALYTICS_OPTIN_DISABLED } from "tests/utils/featureFlagUtils";
import { DEVICE_TAGS } from "tests/utils/tagsUtils";
import { liveDataOnEachApp } from "tests/utils/cliFixtureUtils";

/**
 * Suite: Wallet 4.0 - Asset Aggregation / Asset Market / Asset Detail
 *
 * Wallet 4.0 portfolio aggregation:
 * - Portfolio shows one aggregated row per asset across networks.
 * - Asset rows navigate to the Asset Detail page (/asset/:id).
 * - /market/:id redirects to /asset/:id.
 *
 */

test.describe("Asset aggregation", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    featureFlags: FF_ANALYTICS_OPTIN_DISABLED,
  });

  test.describe("Portfolio aggregation", () => {
    const usdcHolders = [Account.ETH_1, Account.ETH_5];
    test.use({
      cliCommandsOnApp: [
        usdcHolders.map(account => ({
          app: account.currency.speculosApp,
          cmd: liveDataCommand(account),
        })),
        { scope: "test" },
      ],
    });

    test(
      `[${Currency.ETH_USDC.testLabel}] - Aggregated assets show one row per asset and list holding addresses`,
      {
        tag: [...DEVICE_TAGS],
        annotation: {
          type: "TMS",
          description: "B2CQA-5519, B2CQA-5520",
        },
      },
      async ({ app }) => {
        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.portfolio.assetsView.waitForAssetsToLoad();
        await app.portfolio.assetsView.expectSingleAggregatedRow(
          "stablecoins",
          Currency.ETH_USDC.name,
        );

        await app.portfolio.assetsView.clickAggregatedAssetInSection(
          "stablecoins",
          Currency.ETH_USDC.name,
        );
        const assetDetail = app.assetDetail(Currency.ETH_USDC.id);
        await assetDetail.expectLoaded();
        await assetDetail.expectAddressListVisible();
        await assetDetail.expectAddressRowCountAtLeast(2);
        await assetDetail.expectAddressRowsHaveBalance();

        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.portfolio.assetsView.waitForAssetsToLoad();
      },
    );
  });

  test.describe("Asset detail", () => {
    test.use({
      cliCommandsOnApp: liveDataOnEachApp([Account.BTC_NATIVE_SEGWIT_1, Account.ETH_1]),
    });

    test(
      `[${Currency.ETH.testLabel}-${Currency.BTC.testLabel}] - Asset detail shows holding addresses, market info, history and favorites`,
      {
        tag: [...DEVICE_TAGS],
        annotation: {
          type: "TMS",
          description: "B2CQA-5535, B2CQA-5523, B2CQA-5526, B2CQA-5532, B2CQA-5533",
        },
      },
      async ({ app }) => {
        const ethDetail = app.assetDetail(Currency.ETH.id);
        const btcDetail = app.assetDetail(Currency.BTC.id);
        const ticker = Currency.BTC.ticker;

        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.portfolio.assetsView.waitForAssetsToLoad();
        await app.portfolio.assetsView.clickAssetInSection("cryptos", Currency.ETH);
        await ethDetail.expectLoaded();
        await ethDetail.expectAddressListVisible();
        await ethDetail.clickFirstAddressRow();
        await app.account.expectAccountHeaderVisible();
        await app.account.expectAccountBalance();
        await app.account.verifyReceiveButtonVisibility();
        await app.account.verifySendButtonVisibility();
        await app.account.expectLastOperationsVisibility();

        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.portfolio.assetsView.waitForAssetsToLoad();
        await app.portfolio.assetsView.clickAssetInSection("cryptos", Currency.BTC);
        await btcDetail.expectLoaded();
        await btcDetail.expectMarketInfoVisible();
        await btcDetail.expectTotalBalanceVisible();
        await btcDetail.expectAddressListVisible();
        await btcDetail.expectAddAddressVisible();
        await btcDetail.expectTransactionsVisible();
        await btcDetail.clickFirstTransaction();
        await app.operationDrawer.waitForDrawerToBeVisible();
        await app.operationDrawer.closeDrawer();
        await btcDetail.expectPnlCardsVisible();
        await btcDetail.openPnlCardDetail();
        await btcDetail.closePnlCardDetail();

        await btcDetail.addToFavorites();
        await btcDetail.expectFavorited();

        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.portfolio.assetsView.waitForAssetsToLoad();
        await app.marketBanner.clickExploreMarketHeader();
        await app.market.validateMarketList();
        await app.market.selectStarredCategory();
        await app.market.expectStarredListToContainOnly([ticker]);

        await app.market.clickCoinRow(ticker);
        await btcDetail.expectLoaded();
        await btcDetail.expectFavorited();

        await btcDetail.removeFromFavorites();
        await btcDetail.expectNotFavorited();
        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.portfolio.assetsView.waitForAssetsToLoad();
        await app.marketBanner.clickExploreMarketHeader();
        await app.market.selectAllCategory();
        await app.market.validateMarketList();
        await app.market.selectStarredCategory();
        await app.market.expectStarredListEmpty();
        await app.market.expectCoinToNotBeVisible(ticker);
      },
    );
  });
});
