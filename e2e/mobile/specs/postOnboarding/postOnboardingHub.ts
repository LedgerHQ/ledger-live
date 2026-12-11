import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";

import type { ApplicationOptions } from "@e2e/page/index";
import type { PartialFeatures } from "@shared/feature-flags";
import type { TestMetaOptions } from "@e2e/models/testOptions";

export const MOCK_ACTIONS = [
  "assetsTransferMock",
  "syncAccountsMock",
  "discoverWalletMock",
] as const;

// Wallet 4.0 + onboardingWidget come from E2E defaults; only pin flags that would block the widget.
export const POST_ONBOARDING_FLAGS: PartialFeatures = {
  protectServicesMobile: { enabled: false },
  lwmProductTour: { enabled: false },
  llmLedgerSyncEntryPoints: { enabled: false },
};

const POST_ONBOARDING_IN_PROGRESS_ON_STAX = {
  appState: {
    postOnboarding: {
      deviceModelId: "stax",
      walletEntryPointDismissed: false,
      walletEntryPointEligibleForPortfolio: true,
      entryPointFirstDisplayedDate: null,
      actionsToComplete: [...MOCK_ACTIONS],
      actionsCompleted: Object.fromEntries(MOCK_ACTIONS.map(action => [action, false])),
      lastActionCompleted: null,
      postOnboardingInProgress: true,
      onboardingDate: null,
    },
  },
  settings: { hasBeenRedirectedToPostOnboarding: true, preferredDeviceModel: "stax" },
};

// i18n `postOnboarding.drawer.actionCompletedLabel`
export const ACTION_COMPLETED_LABEL = "Complete";

async function initApp(options: ApplicationOptions = {}) {
  await app.init({
    ...POST_ONBOARDING_IN_PROGRESS_ON_STAX,
    featureFlags: { ...POST_ONBOARDING_FLAGS, ...options.featureFlags },
  });
  await app.mainNavigation.waitForWallet40Ready();
}

/**
 * B2CQA-6545. Mock post-onboarding hub flow — no Speculos; each step completes via
 * PostOnboardingMockActionScreen.
 */
export function runPostOnboardingHubFlowTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  describe("Post-onboarding hub", () => {
    beforeAll(async () => {
      await initApp();
    });

    setTeamOwner(Team.ENGAGEMENT);
    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));

    it("Full post-onboarding hub flow — all mock steps", async () => {
      await app.postOnboardingHub.expectWidgetVisible();
      await app.postOnboardingHub.openHubFromWidget();

      for (const actionId of MOCK_ACTIONS) {
        await app.postOnboardingHub.expectActionPending(actionId);
        await app.postOnboardingHub.tapAction(actionId);
        await app.postOnboardingHub.completeMockActionAndReturnToHub();
        await app.postOnboardingHub.expectActionCompleted({
          actionId,
          completedLabel: ACTION_COMPLETED_LABEL,
        });
      }

      await app.postOnboardingHub.expectAllActionsCompleted();
      await app.postOnboardingHub.tapCompleteButton();
      await app.postOnboardingHub.expectWidgetHidden();
    });
  });
}
