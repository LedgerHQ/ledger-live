import {
  BORROW_ASSET_CTA_ACCOUNTS,
  BORROW_ASSET_CTA_NO_SYNC_CONFIG,
} from "@ledgerhq/live-e2e-shared/borrow/assetCtaAccounts";
import {
  borrowAssetCtaVisibilityCases,
  borrowAssetCtaVisibilityFlags,
} from "@ledgerhq/live-e2e-shared/borrow/assetCtaVisibility";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import type { CurrencyType } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { overrideLiveConfig } from "@e2e/bridge/server";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";

async function openAssetFromMarket(currency: CurrencyType) {
  await app.portfolio.scrollToTop();
  await app.portfolio.tapMarketBannerTitle();
  await app.market.expectMarketScreenVisible();
  await app.market.searchAsset(currency.ticker);
  await app.market.expectMarketRowVisible(currency);
  await app.market.openAssetPage(currency);
}

async function leaveAssetToMarketThenPortfolio() {
  await app.market.backToAssetList();
  await app.market.goBack();
}

export function runBorrowAssetCtaVisibilityTests(options: { tmsLink: string; tags: string[] }) {
  const { tmsLink, tags } = options;
  setTeamOwner(Team.EARN);
  describe("Borrow asset CTA visibility", () => {
    beforeAll(async () => {
      await overrideLiveConfig(BORROW_ASSET_CTA_NO_SYNC_CONFIG);
    });

    for (const { name, currency, amount, ctaTitle, enabled } of borrowAssetCtaVisibilityCases) {
      const isHeld = amount !== null;

      describe(name, () => {
        beforeAll(async () => {
          await app.init({
            settings: { hideEmptyTokenAccounts: false },
            appState: { accounts: BORROW_ASSET_CTA_ACCOUNTS },
            featureFlags: {
              analyticsOptIn: { enabled: false },
              lwmWallet40: { enabled: true, params: { lazyOnboarding: false } },
              ...borrowAssetCtaVisibilityFlags(enabled),
            },
          });
          await app.mainNavigation.waitForWallet40Ready();
        });

        afterAll(async () => {
          await (isHeld ? app.common.goToPreviousPage() : leaveAssetToMarketThenPortfolio());
          await app.mainNavigation.waitForWallet40Ready();
        });

        $TmsLink(tmsLink);
        tags.forEach(tag => $Tag(tag));

        it(`[${currency.testLabel}] - Borrow entry - ${name}`, async () => {
          await (isHeld
            ? app.portfolio.goToSpecificAsset(currency.name)
            : openAssetFromMarket(currency));
          await app.assetDetail.expectAssetHolding(currency.ticker, amount);
          await app.assetDetail.expectBorrowAssetCta(ctaTitle);
        });
      });
    }
  });
}
