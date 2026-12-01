import { test } from "tests/fixtures/common";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import {
  FF_ANALYTICS_OPTIN_DISABLED,
  FF_BORROW_DESKTOP,
  borrowMarketsFlag,
} from "tests/utils/featureFlagUtils";
import { DEVICE_TAGS } from "tests/utils/tagsUtils";
import type { Application } from "tests/page";

const USDC = Currency.ETH_USDC;
const USDT = Currency.ETH_USDT;
const WBTC = Currency.ETH_WBTC;
const xrayTicket = "B2CQA-XXXX";

const borrowFlags = (markets: Record<string, string[]>, options?: { enabled?: boolean }) => ({
  ...FF_ANALYTICS_OPTIN_DISABLED,
  ...FF_BORROW_DESKTOP,
  ...borrowMarketsFlag(markets, options),
});

async function openUsdcAssetPage(app: Application) {
  await app.mainNavigation.openTargetFromMainNavigation("home");
  await app.portfolio.assetsView.waitForAssetsToLoad();
  await app.portfolio.assetsView.clickAggregatedAssetInSection("stablecoins", USDC.name);
  await app.assetDetail(USDC.id).expectLoaded();
}

test.describe("Borrow CTA on asset pages", () => {
  test.use({
    teamOwner: Team.EARN,
    userdata: "portfolioWithManyStablecoins",
  });

  test.describe("Collateral asset", () => {
    test.use({ featureFlags: borrowFlags({ [USDT.id]: [USDC.id] }) });

    test(
      `[${USDC.testLabel}] - Collateral asset page shows the Borrow stablecoins CTA`,
      {
        tag: [...DEVICE_TAGS],
        annotation: { type: "TMS", description: xrayTicket },
      },
      async ({ app }) => {
        await openUsdcAssetPage(app);
        await app.assetDetail(USDC.id).expectBorrowCtaVisible("Borrow stablecoins");
      },
    );
  });

  test.describe("Borrowable stablecoin", () => {
    test.use({ featureFlags: borrowFlags({ [USDC.id]: [WBTC.id] }) });

    test(
      `[${USDC.testLabel}] - Borrowable stablecoin CTA opens the Borrow deposit flow`,
      {
        tag: [...DEVICE_TAGS],
        annotation: { type: "TMS", description: xrayTicket },
      },
      async ({ app }) => {
        await openUsdcAssetPage(app);
        await app.assetDetail(USDC.id).expectBorrowCtaVisible(`Borrow ${USDC.ticker}`);

        await app.borrow.goAndWaitForBorrowColdStart(async () =>
          app.assetDetail(USDC.id).clickBorrowCta(),
        );
        await app.borrow.expectWebViewEntryParams({
          intent: "deposit",
          loanCurrencyId: USDC.id,
          source: "asset_page",
        });
      },
    );

    test(
      `[${USDC.testLabel}] - Borrow deposit deep link opens the Borrow deposit flow`,
      {
        tag: [...DEVICE_TAGS],
        annotation: { type: "TMS", description: xrayTicket },
      },
      async ({ app }) => {
        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.borrow.goAndWaitForBorrowColdStart(async () =>
          app.mainNavigation.openDeeplink(
            `ledgerwallet://borrow?intent=deposit&loanCurrencyId=${USDC.id}&source=asset_page`,
          ),
        );
        await app.borrow.expectWebViewEntryParams({
          intent: "deposit",
          loanCurrencyId: USDC.id,
          source: "deeplink",
        });
      },
    );
  });

  test.describe("Asset outside the borrow markets", () => {
    test.use({ featureFlags: borrowFlags({ [USDT.id]: [WBTC.id] }) });

    test(
      `[${USDC.testLabel}] - Asset page outside the borrow markets hides the Borrow CTA`,
      {
        tag: [...DEVICE_TAGS],
        annotation: { type: "TMS", description: xrayTicket },
      },
      async ({ app }) => {
        await openUsdcAssetPage(app);
        await app.assetDetail(USDC.id).expectBorrowCtaHidden();
      },
    );
  });

  test.describe("borrowMarkets disabled", () => {
    test.use({ featureFlags: borrowFlags({ [USDC.id]: [WBTC.id] }, { enabled: false }) });

    test(
      `[${USDC.testLabel}] - Disabled borrowMarkets flag hides the Borrow CTA`,
      {
        tag: [...DEVICE_TAGS],
        annotation: { type: "TMS", description: xrayTicket },
      },
      async ({ app }) => {
        await openUsdcAssetPage(app);
        await app.assetDetail(USDC.id).expectBorrowCtaHidden();
      },
    );
  });
});
