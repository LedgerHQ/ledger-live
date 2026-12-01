import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { getLoadedAccountId, getLoadedTokenAccountId } from "@e2e/utils/loadedAccounts";
import { WALLET_WITH_MANY_STABLECOINS } from "@e2e/utils/seedAccounts";

const TAGS = ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"];

const DAI_TICKER = Currency.POL_DAI.ticker;
const USDT_TICKER = Currency.ETH_USDT.ticker;
const USDT_ASSET_NAME = Currency.ETH_USDT.name;
const POLYGON_DAI_ASSET_NAME = Currency.POL_DAI.name;
const POLYGON_ACCOUNT_NAME = "Polygon 1";

const DAI_ASSET_NAME = Currency.POL_DAI.aggregatedName!;
const USDT_MARKET_ID = Currency.ETH_USDT.market!.id;
const USDT_MARKET_NAME = Currency.ETH_USDT.market!.name;

// CAL token id of the aggregated Polygon DAI holding.
const POLYGON_DAI_TOKEN_ID = "polygon/erc20/(pos)_dai_stablecoin";

const ethereumAccountId = () => getLoadedAccountId(Currency.ETH.id);
const polygonAccountId = () => getLoadedAccountId(Currency.MATIC.id);
const polygonDaiAccountId = () =>
  getLoadedTokenAccountId({ parentCurrencyId: Currency.MATIC.id, tokenId: POLYGON_DAI_TOKEN_ID });

// lazyOnboarding is forced off: leaving it on opened onboarding modals at startup that
// broke this flow.
const ASSET_AGGREGATION_FEATURE_FLAGS = {
  lwmWallet40: {
    enabled: true,
    params: {
      lazyOnboarding: false,
      brazePlacement: true,
      earnUpselling: true,
      earnSimulator: true,
    },
  },
};

const getAddressFromAccountId = (accountId: string) => {
  const address = accountId.split(":")[3];
  if (!address) throw new Error(`Unable to resolve address from account id: ${accountId}`);
  return address;
};

const getAddressPrefix = (accountId: string) => getAddressFromAccountId(accountId).slice(0, 4);

const ensurePortfolioReady = async () => {
  if (await app.account.isAccountDetailVisible()) {
    await app.account.goBackFromAccountDetail();
  }

  if (await app.assetDetail.isAssetDetailPageVisible()) {
    await app.common.goToPreviousPage();
  }

  if (await app.portfolio.isStablecoinListPageVisible()) {
    await app.common.goToPreviousPage();
  }

  await app.wallet40Drawers.closeWallet40BlockingDrawersIfVisible();
  await app.mainNavigation.waitForWallet40Ready();
};

type StablecoinAssetOptions = {
  assetName: string;
  ticker: string;
};

const openStablecoinAssetDetail = async (options: StablecoinAssetOptions) => {
  const { assetName, ticker } = options;
  if (!(await app.portfolio.isStablecoinListPageVisible())) {
    await ensurePortfolioReady();
    await app.portfolio.openStablecoinsListW40();
  } else {
    await app.portfolio.checkStablecoinListPageVisible();
  }

  await app.portfolio.checkAggregatedAssetRowVisible(assetName, { inStablecoinList: true });
  await app.portfolio.openAssetDetailW40(assetName, { inStablecoinList: true });
  await app.assetDetail.expectAssetDetailPageForTicker(ticker);
};

const ensureDaiAssetDetail = async () => {
  if (await app.assetDetail.isAssetDetailPageForTickerVisible(DAI_TICKER)) {
    return;
  }

  await openStablecoinAssetDetail({ assetName: DAI_ASSET_NAME, ticker: DAI_TICKER });
};

setTeamOwner(Team.WALLET_XP);
describe("Asset aggregation", () => {
  beforeAll(async () => {
    await app.init({
      ...WALLET_WITH_MANY_STABLECOINS,
      featureFlags: ASSET_AGGREGATION_FEATURE_FLAGS,
    });
    await app.mainNavigation.waitForWallet40Ready();
    await app.wallet40Drawers.closeWallet40BlockingDrawersIfVisible();
  });

  TAGS.forEach(tag => $Tag(tag));

  $TmsLink("B2CQA-5519");
  $TmsLink("B2CQA-5520");
  it(`[${Currency.POL_DAI.testLabel}] - Aggregated assets show one row per asset and list holding addresses`, async () => {
    await app.portfolio.openStablecoinsListW40();
    await app.portfolio.checkAggregatedAssetRowVisible(DAI_ASSET_NAME, { inStablecoinList: true });
    const aggregatedAssetRowCount = await app.portfolio.getAggregatedAssetRowCount(DAI_ASSET_NAME);
    expect(aggregatedAssetRowCount).toBe(1);
    await app.portfolio.checkAssetCountervalueVisible(DAI_ASSET_NAME, { inStablecoinList: true });

    await app.portfolio.openAssetDetailW40(DAI_ASSET_NAME, { inStablecoinList: true });
    await app.assetDetail.expectAssetDetailPageForTicker(DAI_TICKER);
    await app.assetDetail.expectHoldingAddressDetails([
      {
        accountId: polygonAccountId(),
        name: "Polygon 1",
        addressFragment: getAddressPrefix(polygonAccountId()),
      },
      {
        accountId: ethereumAccountId(),
        name: "Ethereum 1",
        addressFragment: getAddressPrefix(ethereumAccountId()),
      },
    ]);
    await app.assetDetail.expectHoldingAddressBalancesSumToTotal(
      [polygonAccountId(), ethereumAccountId()],
      DAI_TICKER,
    );
  });

  $TmsLink("B2CQA-5523");
  $TmsLink("B2CQA-5526");
  it(`[${Currency.POL_DAI.testLabel}] - Asset detail shows market info, balances, addresses and transaction history`, async () => {
    await ensureDaiAssetDetail();
    await app.assetDetail.expectMarketDataVisible();
    await app.assetDetail.expectTotalBalanceCryptoForTicker(DAI_TICKER);
    await app.assetDetail.expectPortfolioSectionsVisible();
    const visibleDaiTransactionCount =
      await app.assetDetail.getVisibleTransactionCountForTicker(DAI_TICKER);
    expect(visibleDaiTransactionCount).toBeGreaterThan(0);
    await app.assetDetail.openFirstTransaction(DAI_TICKER);
    await app.operationDetails.checkTransactionDetailsVisibility();
    await app.operationDetails.expectOperationAmountTicker(DAI_TICKER);
    await app.operationDetails.checkViewInExplorerButtonVisible();

    await app.common.goToPreviousPage();
    await app.assetDetail.expectAssetDetailPageForTicker(DAI_TICKER);
  });

  $TmsLink("B2CQA-5535");
  it(`[${Currency.POL_DAI.testLabel}] - Opening a holding address shows the address detail page`, async () => {
    await ensureDaiAssetDetail();
    await app.assetDetail.openHoldingAddress(polygonAccountId());

    await app.account.waitAndVerifyTokenAccountName({
      tokenName: POLYGON_DAI_ASSET_NAME,
      parentAccountName: POLYGON_ACCOUNT_NAME,
    });
    await app.account.expectAccountAddressLabel({
      accountId: polygonDaiAccountId(),
      address: getAddressFromAccountId(polygonDaiAccountId()),
    });
    await app.account.expectAccountBalanceVisible(polygonDaiAccountId());
    await app.account.expectReceiveAndSendActionsVisible();
    await app.account.expectOperationHistoryVisible(polygonDaiAccountId());
  });

  $TmsLink("B2CQA-5532");
  $TmsLink("B2CQA-5533");
  it(`[${Currency.ETH_USDT.testLabel}] - Star an asset and filter the market list by starred`, async () => {
    // DAI is intentionally not used here because its Asset Detail favorite flow is currently broken.
    await openStablecoinAssetDetail({ assetName: USDT_ASSET_NAME, ticker: USDT_TICKER });
    await app.assetDetail.addToFavorites();

    await app.market.openViaDeeplink();
    await app.market.expectMarketScreenVisible();
    await app.market.filterStarredAssetsOnMarketScreen();
    const isStarredAssetListed = await app.market.isMarketScreenItemVisible({
      marketId: USDT_MARKET_ID,
      title: USDT_MARKET_NAME,
    });
    expect(isStarredAssetListed).toBe(true);
  });
});
