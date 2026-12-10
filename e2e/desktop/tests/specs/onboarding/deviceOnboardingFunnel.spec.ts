import test from "tests/fixtures/mockServerDevice";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { deviceWithScreenTags } from "tests/utils/tagsUtils";
import { deviceOnboardingFunnelFlags } from "tests/utils/featureFlagUtils";

const FUNNEL_TAGS = ["@onboarding", ...deviceWithScreenTags()];

// The Developer settings route, which holds the QA screen, exists only in developer mode.
const DEVELOPER_MODE_SETTINGS = {
  shareAnalytics: false,
  hasSeenAnalyticsOptInPrompt: true,
  developerMode: true,
};

test.describe("Device onboarding funnel - seeded device", () => {
  test.use({
    teamOwner: Team.ENGAGEMENT,
    settings: DEVELOPER_MODE_SETTINGS,
    featureFlags: deviceOnboardingFunnelFlags(),
    mockDeviceParams: { onboarded: true },
  });

  test("Closing the funnel brings back the QA screen", { tag: FUNNEL_TAGS }, async ({ app }) => {
    await app.deviceOnboardingQa.open();
    await app.deviceOnboardingQa.connect();
    await app.deviceOnboardingQa.expectFunnelRunning();

    await app.deviceOnboardingQa.closeFunnel();

    await app.deviceOnboardingQa.expectExitedWith("userQuit");
  });
});

test.describe("Device onboarding funnel - unseeded device", () => {
  test.use({
    teamOwner: Team.ENGAGEMENT,
    settings: DEVELOPER_MODE_SETTINGS,
    featureFlags: deviceOnboardingFunnelFlags({ connectUnseededDevice: false }),
    mockDeviceParams: { onboarded: false },
  });

  test("Leaves the funnel for the legacy onboarding", { tag: FUNNEL_TAGS }, async ({ app }) => {
    await app.deviceOnboardingQa.open();
    await app.deviceOnboardingQa.connect();

    await app.deviceOnboardingQa.expectExitedWith("legacyFallback");
  });
});
