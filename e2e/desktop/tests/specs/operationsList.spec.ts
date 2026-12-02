import { test } from "tests/fixtures/common";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { buildTags } from "tests/utils/tagsUtils";

test.describe("Operations history", () => {
  test.use({
    teamOwner: Team.WALLET_XP,
    userdata: "skip-onboarding-with-last-seen-device",
    cliCommands: [liveDataCommand(Account.ETH_1)],
    speculosApp: Account.ETH_1.currency.speculosApp,
    speculosForSetupOnly: true,
  });

  test(
    "Operations list entry points, layout, details drawer and CSV export",
    {
      tag: buildTags({ currencyId: Account.ETH_1.currency.id }),
      annotation: {
        type: "TMS",
        description: "B2CQA-5256, B2CQA-5266, B2CQA-5274, B2CQA-5276, B2CQA-5282, B2CQA-5331",
      },
    },
    async ({ app }) => {
      const { testId } = test.info();

      await app.mainNavigation.openTargetFromMainNavigation("home");

      await app.history.openFromTopBar();
      await app.history.expectHistoryPageVisible();

      await app.history.expectFourColumnLayout();

      await app.history.expectRowRendersForOut();

      await app.history.expectRowRendersForIn();

      const clickedRow = await app.history.clickFirstOperationRow();
      await app.operationDrawer.expectOperationDetailsVisible(clickedRow);
      await app.operationDrawer.closeDrawer();

      await app.layout.waitForSyncButtonToBeEnabled({ slowSync: true });
      await app.history.clickExportCsv();
      await app.history.selectFirstAccountForExport();
      await app.history.expectExportButtonEnabled();
      await app.history.confirmExportCsvAndWaitForFile(testId);
      await app.history.expectExportedFileContents(testId);
      await app.history.closeExportSuccessDialog();
    },
  );
});
