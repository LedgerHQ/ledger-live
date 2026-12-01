import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { FF_BORROW_ENABLED, borrowMarketsFlag } from "@e2e/utils/featureFlagUtils";

const TAGS = ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5"];
const TMS_LINK = "B2CQA-XXXX";
const WALLET_40_STABLECOINS_FIXTURE = "wallet40-many-stablecoins";

const USDT = Currency.ETH_USDT;
const USDC = Currency.ETH_USDC;
const WBTC = Currency.ETH_WBTC;

const borrowFeatureFlags = (
  markets: Record<string, string[]>,
  options?: { enabled?: boolean },
) => ({
  lwmWallet40: {
    enabled: true,
    params: {
      lazyOnboarding: false,
      brazePlacement: true,
      earnUpselling: true,
      earnSimulator: true,
    },
  },
  ...FF_BORROW_ENABLED,
  ...borrowMarketsFlag(markets, options),
});

async function initWithBorrowMarkets(featureFlags: ReturnType<typeof borrowFeatureFlags>) {
  await app.init({ userdata: WALLET_40_STABLECOINS_FIXTURE, featureFlags });
  await app.mainNavigation.waitForWallet40Ready();
  await app.wallet40Drawers.closeWallet40BlockingDrawersIfVisible();
}

async function openUsdtAssetDetail() {
  await app.mainNavigation.openPortfolioViaDeeplink();
  await app.wallet40Drawers.closeWallet40BlockingDrawersIfVisible();
  await app.portfolio.openStablecoinsListW40();
  await app.portfolio.openAssetDetailW40(USDT.name, { inStablecoinList: true });
  await app.assetDetail.expectAssetDetailPageForTicker(USDT.ticker);
}

setTeamOwner(Team.EARN);

describe("Borrow CTA on asset pages - borrowable stablecoin", () => {
  beforeAll(async () => {
    await initWithBorrowMarkets(borrowFeatureFlags({ [USDT.id]: [WBTC.id] }));
  });

  TAGS.forEach(tag => $Tag(tag));

  $TmsLink(TMS_LINK);
  it(`[${USDT.testLabel}] - Borrowable stablecoin CTA opens the Borrow deposit flow`, async () => {
    await openUsdtAssetDetail();
    await app.assetDetail.expectBorrowCtaVisible(`Borrow ${USDT.ticker}`);
    await app.assetDetail.tapBorrowCta();
    await app.borrow.expectBorrowScreenVisible();
    await app.borrow.expectWebviewEntryParams({
      intent: "deposit",
      loanCurrencyId: USDT.id,
      source: "asset_page",
    });
  });

  $TmsLink(TMS_LINK);
  it(`[${USDT.testLabel}] - Borrow deposit deep link opens the Borrow deposit flow`, async () => {
    await app.borrow.openViaDeeplink(`intent=deposit&loanCurrencyId=${USDT.id}&source=asset_page`);
    await app.borrow.expectWebviewEntryParams({
      intent: "deposit",
      loanCurrencyId: USDT.id,
      source: "deeplink",
    });
  });
});

describe("Borrow CTA on asset pages - collateral asset", () => {
  beforeAll(async () => {
    await initWithBorrowMarkets(borrowFeatureFlags({ [USDC.id]: [USDT.id] }));
  });

  TAGS.forEach(tag => $Tag(tag));

  $TmsLink(TMS_LINK);
  it(`[${USDT.testLabel}] - Collateral asset page shows the Borrow stablecoins CTA`, async () => {
    await openUsdtAssetDetail();
    await app.assetDetail.expectBorrowCtaVisible("Borrow stablecoins");
  });
});

describe("Borrow CTA on asset pages - asset outside the borrow markets", () => {
  beforeAll(async () => {
    await initWithBorrowMarkets(borrowFeatureFlags({ [USDC.id]: [WBTC.id] }));
  });

  TAGS.forEach(tag => $Tag(tag));

  $TmsLink(TMS_LINK);
  it(`[${USDT.testLabel}] - Asset page outside the borrow markets hides the Borrow CTA`, async () => {
    await openUsdtAssetDetail();
    await app.assetDetail.expectBorrowCtaHidden();
  });
});

describe("Borrow CTA on asset pages - borrowMarkets disabled", () => {
  beforeAll(async () => {
    await initWithBorrowMarkets(borrowFeatureFlags({ [USDT.id]: [WBTC.id] }, { enabled: false }));
  });

  TAGS.forEach(tag => $Tag(tag));

  $TmsLink(TMS_LINK);
  it(`[${USDT.testLabel}] - Disabled borrowMarkets flag hides the Borrow CTA`, async () => {
    await openUsdtAssetDetail();
    await app.assetDetail.expectBorrowCtaHidden();
  });
});
