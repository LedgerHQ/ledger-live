import { test } from "tests/fixtures/common";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import type { PartialFeatures } from "@shared/feature-flags";
import { mockEarnPositions, mockEarnPositionsFailure } from "tests/utils/earnPositionsMock";
import {
  FF_ACCOUNT_DETAIL_DISABLED,
  FF_ACCOUNT_DETAIL_ENABLED,
  FF_STAKE_POSITION_ACCOUNT_PAGE,
} from "tests/utils/featureFlagUtils";
import { openAccountPage, readActiveSolanaStakePosition } from "tests/utils/stakePositionUtils";
import { buildTags } from "tests/utils/tagsUtils";

// The QA seed must keep an active stake on this account: without one the tests fail, never skip.
// They stop on the device step, whose Solana screens have no device labels yet. Each test reads the stake
// from the accounts list, registers its mocks, and only then opens the account page: its delegations ask for
// the validator list on mount and the coin module caches the answer, so a later mock would never be read.
const account = Account.SOL_2;
const tags = buildTags({ currencyId: account.currency.id });
// "[EARN] Active position - Earn more and Deactivate", the case of the position details and the deactivation.
const ACTIVE_POSITION_TMS = "B2CQA-7165";
// "[EARN][Error] Legacy account page - /v3/stakes 500 then recovery".
const LOAD_ERROR_TMS = "B2CQA-7171";

function useStakePositionFixtures(accountPageFlags: PartialFeatures) {
  test.use({
    speculosApp: account.currency.speculosApp,
    cliCommands: [liveDataCommand(account)],
    featureFlags: { ...FF_STAKE_POSITION_ACCOUNT_PAGE, ...accountPageFlags },
  });
}

test.describe("Stake position", () => {
  test.use({ teamOwner: Team.EARN, env: { DISABLE_TRANSACTION_BROADCAST: "1" } });

  test.describe("Account page", () => {
    useStakePositionFixtures(FF_ACCOUNT_DETAIL_DISABLED);

    test(
      `[${account.currency.testLabel}] - View stake position details - account page`,
      { tag: tags, annotation: { type: "TMS", description: ACTIVE_POSITION_TMS } },
      async ({ app }) => {
        const position = await readActiveSolanaStakePosition(app, account);
        const earnBackend = await mockEarnPositions(app, position);
        await openAccountPage({ app, account, mocks: earnBackend });
        await app.account.openStakePositionDetails(position);
        await app.stakePositionDialog.expectDetailsVisible(earnBackend.figures);
      },
    );

    test(
      `[${account.currency.testLabel}] - Deactivate stake position up to the device - account page`,
      { tag: tags, annotation: { type: "TMS", description: ACTIVE_POSITION_TMS } },
      async ({ app }) => {
        const position = await readActiveSolanaStakePosition(app, account);
        const earnBackend = await mockEarnPositions(app, position);
        await openAccountPage({ app, account, mocks: earnBackend });
        await app.account.openStakePositionDetails(position);
        await app.stakePositionDialog.clickDeactivate();
        await app.stakePositionDialog.confirmDeactivation();
        await app.stakePositionDialog.expectDeviceStep();
      },
    );

    test(
      `[${account.currency.testLabel}] - View stake position details after a load error - account page`,
      { tag: tags, annotation: { type: "TMS", description: LOAD_ERROR_TMS } },
      async ({ app }) => {
        const position = await readActiveSolanaStakePosition(app, account);
        const earnBackend = await mockEarnPositionsFailure(app, position);
        await openAccountPage({ app, account, mocks: earnBackend });
        await app.account.openStakePositionDetails(position);
        await app.stakePositionDialog.expectErrorState();
        earnBackend.recover();
        await app.stakePositionDialog.clickTryAgain();
        await app.stakePositionDialog.expectDetailsVisible(earnBackend.figures);
      },
    );
  });

  test.describe("Account detail page", () => {
    useStakePositionFixtures(FF_ACCOUNT_DETAIL_ENABLED);

    test(
      `[${account.currency.testLabel}] - View stake position details - account detail page`,
      { tag: tags, annotation: { type: "TMS", description: ACTIVE_POSITION_TMS } },
      async ({ app }) => {
        const position = await readActiveSolanaStakePosition(app, account);
        const earnBackend = await mockEarnPositions(app, position);
        await openAccountPage({ app, account, mocks: earnBackend });
        await app.account.openStakePositionDetails(position);
        await app.stakePositionDialog.expectDetailsVisible(earnBackend.figures);
      },
    );
  });
});
