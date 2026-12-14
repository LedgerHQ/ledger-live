import test from "tests/fixtures/common";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { FF_POST_ONBOARDING_MOCK_DESKTOP } from "tests/utils/featureFlagUtils";
import { deviceTagsWithoutLNS } from "tests/utils/tagsUtils";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import { NO_LAST_SEEN_DEVICE_SETTINGS } from "tests/utils/userdata";

const MOCK_ACTIONS = [
  PostOnboardingActionId.claimMock,
  PostOnboardingActionId.personalizeMock,
  PostOnboardingActionId.migrateAssetsMock,
];

const POST_ONBOARDING_IN_PROGRESS = {
  deviceModelId: "stax",
  walletEntryPointDismissed: false,
  entryPointFirstDisplayedDate: null,
  walletEntryPointEligibleForPortfolio: true,
  actionsToComplete: MOCK_ACTIONS,
  actionsCompleted: Object.fromEntries(MOCK_ACTIONS.map(actionId => [actionId, false])),
  lastActionCompleted: null,
  postOnboardingInProgress: true,
  onboardingDate: null,
};

/**
 * B2CQA-6545. Mock post-onboarding widget flow — no Speculos; each step completes via
 * PostOnboardingMockAction side drawer.
 */
test.describe("Post-onboarding hub", () => {
  test.use({
    teamOwner: Team.ENGAGEMENT,
    appState: { postOnboarding: POST_ONBOARDING_IN_PROGRESS },
    settings: {
      ...NO_LAST_SEEN_DEVICE_SETTINGS,
      preferredDeviceModel: "stax",
      hasBeenRedirectedToPostOnboarding: true,
      hasBeenUpsoldRecover: true,
    },
    featureFlags: FF_POST_ONBOARDING_MOCK_DESKTOP,
  });

  test(
    "Full post-onboarding widget flow — all mock steps",
    {
      tag: [...deviceTagsWithoutLNS(), "@postOnboarding"],
      annotation: { type: "TMS", description: "B2CQA-6545" },
    },
    async ({ app }) => {
      await app.mainNavigation.openTargetFromMainNavigation("home");
      await app.postOnboarding.expectWidgetVisible();
      await app.postOnboarding.openDialogFromWidget();

      const lastActionId = MOCK_ACTIONS.at(-1);

      for (const actionId of MOCK_ACTIONS) {
        const isLast = actionId === lastActionId;

        await app.postOnboarding.expectActionPending(actionId);
        await app.postOnboarding.clickAction(actionId);
        await app.postOnboarding.completeMockAction();

        if (isLast) break;

        await app.postOnboarding.expectDialogVisible();
        await app.postOnboarding.expectActionCompleted(actionId);
      }

      await app.postOnboarding.expectWidgetHidden();
    },
  );
});
