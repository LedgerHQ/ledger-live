import React from "react";
import { Route, Routes } from "react-router";
import { within } from "@testing-library/react";
import { initialState as POST_ONBOARDING_INITIAL_STATE } from "@ledgerhq/live-common/postOnboarding/reducer";
import { SettingsRoute } from "LLD/features/Settings";
import PostOnboardingProviderWrapped from "~/renderer/components/PostOnboardingHub/logic/PostOnboardingProviderWrapped";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import { LedgerRecoverSubscriptionStateEnum } from "~/types/recoverSubscriptionState";
import { render, screen, withFlagOverrides } from "tests/testSetup";

const NOW = new Date("2026-01-02T03:04:05.000Z");

function renderPostOnboardingTool() {
  return render(
    <PostOnboardingProviderWrapped>
      <Routes>
        <Route path="/settings/*" element={<SettingsRoute legacySettings={null} />} />
        <Route path="/post-onboarding" element={<span>Post onboarding hub</span>} />
      </Routes>
    </PostOnboardingProviderWrapped>,
    {
      initialRoute: "/settings/debug/postOnboarding",
      initialState: {
        ...withFlagOverrides({
          newSettings: { enabled: true },
          onboardingWidget: { enabled: false },
        }),
        settings: { ...SETTINGS_INITIAL_STATE, developerMode: true },
        postOnboarding: { ...POST_ONBOARDING_INITIAL_STATE, onboardingDate: null },
      },
      userEventOptions: { advanceTimers: jest.advanceTimersByTime },
    },
  );
}

const rowButton = (testID: string) => within(screen.getByTestId(testID)).getByRole("button");

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

describe("Post-onboarding tool of the Debug section", () => {
  it("stores the onboarding date of today, then clears it", async () => {
    const { user, store } = renderPostOnboardingTool();

    expect(screen.getByText("Current: null")).toBeInTheDocument();

    await user.click(rowButton("settings-debug-post-onboarding-date-set"));
    expect(store.getState().postOnboarding.onboardingDate).toBe(NOW.toISOString());
    expect(screen.getByText(`Current: ${NOW.toISOString()}`)).toBeInTheDocument();

    await user.click(rowButton("settings-debug-post-onboarding-date-reset"));
    expect(store.getState().postOnboarding.onboardingDate).toBeNull();
  });

  it("starts the mock Stax post onboarding and opens its hub", async () => {
    const { user, store } = renderPostOnboardingTool();

    await user.click(rowButton("settings-debug-post-onboarding-start-stax-mock"));

    expect(store.getState().postOnboarding.deviceModelId).toBe("stax");
    expect(store.getState().postOnboarding.actionsToComplete.length).toBeGreaterThan(0);
    expect(screen.getByText("Post onboarding hub")).toBeInTheDocument();
  });

  it("fakes a complete Recover subscription and shows its banner again", async () => {
    const { user, store } = renderPostOnboardingTool();

    await user.click(rowButton("settings-debug-post-onboarding-recover-complete"));

    expect(Object.values(store.getState().recoverState.protectIdState)).toEqual([
      expect.objectContaining({
        subscriptionState: LedgerRecoverSubscriptionStateEnum.BACKUP_DONE,
        displayBanner: true,
      }),
    ]);
  });
});
