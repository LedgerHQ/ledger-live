import { BORROW_ASSET_CTA_ACCOUNTS } from "@ledgerhq/live-e2e-shared/borrow/assetCtaAccounts";
import {
  borrowAssetCtaVisibilityCases,
  borrowAssetCtaVisibilityFlags,
} from "@ledgerhq/live-e2e-shared/borrow/assetCtaVisibility";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { test } from "tests/fixtures/common";
import { DEVICE_TAGS } from "tests/utils/tagsUtils";

test.describe("Borrow asset CTA visibility", () => {
  test.use({
    teamOwner: Team.EARN,
    appState: { accounts: BORROW_ASSET_CTA_ACCOUNTS },
    env: { SYNC_BOOT_DELAY: "120000" },
  });

  for (const {
    name,
    assetId,
    ticker,
    amount,
    ctaTitle,
    enabled,
  } of borrowAssetCtaVisibilityCases) {
    test.describe(name, () => {
      test.use({ featureFlags: borrowAssetCtaVisibilityFlags(enabled) });

      test(
        `[${ticker}] - Borrow entry - ${name}`,
        { tag: [...DEVICE_TAGS], annotation: { type: "TMS", description: "B2CQA-7169" } },
        async ({ app }) => {
          await app.mainNavigation.openDeeplink(`ledgerwallet://asset/${assetId}`);
          const asset = app.assetDetail(assetId);
          await asset.expectLoaded();
          await asset.expectAssetHolding({ ticker, amount });
          await asset.expectBorrowAssetCta(ctaTitle);
        },
      );
    });
  }
});
