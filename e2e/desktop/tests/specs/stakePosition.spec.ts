import { test } from "tests/fixtures/common";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { observeEarnPositions } from "tests/utils/earnPositions";
import { FF_STAKE_POSITION_ACCOUNT_PAGE } from "tests/utils/featureFlagUtils";
import { readActiveSolanaStakePosition } from "tests/utils/stakePositionUtils";
import { buildTags } from "tests/utils/tagsUtils";

const account = Account.SOL_2;
const tags = buildTags({ currencyId: account.currency.id });
// "[EARN] Active position - Earn more and Deactivate", the case of the position details and the deactivation.
const ACTIVE_POSITION_TMS = "B2CQA-7165";

test.describe("Stake position", () => {
  test.use({
    teamOwner: Team.EARN,
    env: { DISABLE_TRANSACTION_BROADCAST: "1" },
    speculosApp: account.currency.speculosApp,
    cliCommands: [liveDataCommand(account)],
    featureFlags: FF_STAKE_POSITION_ACCOUNT_PAGE,
  });

  // The account page layout is not pinned: the `account-detail` preset of the workflow switches it,
  // and the same journey runs on both.
  // The Earn backend is real: the dialog is compared with its answer. The load error is covered by
  // `stakePosition.integration.test.tsx`.
  test(
    `[${account.currency.testLabel}] - View and deactivate a stake position up to the device`,
    { tag: tags, annotation: { type: "TMS", description: ACTIVE_POSITION_TMS } },
    async ({ app }) => {
      const position = await readActiveSolanaStakePosition(app, account);
      const earnBackend = await observeEarnPositions(app, position);
      await app.accounts.navigateToAccountByName(account.accountName);
      await app.account.openStakePositionDetails(position);
      await app.stakePositionDialog.expectDetailsVisible(earnBackend.figures);
      await app.stakePositionDialog.clickDeactivate();
      await app.stakePositionDialog.confirmDeactivation();
      await app.stakePositionDialog.expectDeviceStep();
    },
  );
});
