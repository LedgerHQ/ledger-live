import { BORROW_ASSET_CTA_ACCOUNTS } from "@ledgerhq/live-e2e-shared/borrow/assetCtaAccounts";
import {
  borrowAssetCtaVisibilityCases,
  borrowAssetCtaVisibilityFlags,
} from "@ledgerhq/live-e2e-shared/borrow/assetCtaVisibility";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";

export function runBorrowAssetCtaVisibilityTests(options: { tmsLink: string; tags: string[] }) {
  const { tmsLink, tags } = options;
  setTeamOwner(Team.EARN);
  describe("Borrow asset CTA visibility", () => {
    for (const {
      name,
      assetId,
      ticker,
      amount,
      ctaTitle,
      enabled,
    } of borrowAssetCtaVisibilityCases) {
      $TmsLink(tmsLink);
      tags.forEach(tag => $Tag(tag));

      it(`[${ticker}] - Borrow entry - ${name}`, async () => {
        await app.init({
          settings: { hideEmptyTokenAccounts: false },
          appState: { accounts: BORROW_ASSET_CTA_ACCOUNTS },
          featureFlags: {
            lwmWallet40: { enabled: true, params: { lazyOnboarding: false } },
            ...borrowAssetCtaVisibilityFlags(enabled),
          },
        });
        await app.assetAccountsPage.openAssetPageViaDeeplink(assetId);
        await app.assetDetail.expectAssetHolding({ ticker, amount });
        await app.assetDetail.expectBorrowAssetCta(ctaTitle);
      });
    }
  });
}
