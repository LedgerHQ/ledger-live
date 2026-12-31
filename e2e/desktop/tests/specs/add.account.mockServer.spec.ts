import { AppInfos } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import test from "tests/fixtures/mockServerDevice";
import { ownedBy } from "tests/utils/allureUtils";
import { FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED } from "tests/utils/featureFlagUtils";
import { buildTags } from "tests/utils/tagsUtils";

test.describe(
  "Add account - Device Intent (mock server)",
  ownedBy(coinTeamOwner(Currency.ETH.id), { folder: TestFolder.ACCOUNTS }),
  () => {
    test.use({
      featureFlags: FF_ADD_ACCOUNT_DEVICE_INTENT_ENABLED,
      mockDeviceParams: { apps: [{ name: AppInfos.ETHEREUM.name }] },
    });

    test(
      `[${Currency.ETH.testLabel}] - Add account - open the app on a mock device`,
      {
        tag: buildTags({ currencyId: Currency.ETH.id }),
        annotation: { type: "TMS", description: "B2CQA-7683" },
      },
      async ({ app, mockServer }) => {
        await app.portfolio.expectPortfolioEmptyState();
        await app.portfolio.clickAddAccountButton();
        await app.modularDialog.selectAssetByTicker(Currency.ETH);
        await app.modularDialog.selectNetwork(Currency.ETH);
        await mockServer.openAppInExecutor({
          isIntentReady: () => app.addAccountFlow.isSelectionVisible(),
        });
        await app.addAccountFlow.expectAccountsReady();
        await mockServer.expectRunningApp(AppInfos.ETHEREUM.name);
        await app.addAccountFlow.confirmSelection();
        await app.scanAccountsDrawer.expectSuccessStepVisibility();
        await app.scanAccountsDrawer.clickCloseButton();
      },
    );
  },
);
