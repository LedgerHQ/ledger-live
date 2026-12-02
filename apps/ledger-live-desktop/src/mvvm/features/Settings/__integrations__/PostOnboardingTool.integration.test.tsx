import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { within } from "@testing-library/react";
import { initialState as POST_ONBOARDING_INITIAL_STATE } from "@ledgerhq/live-common/postOnboarding/reducer";
import { SettingsRoute } from "LLD/features/Settings";
import PostOnboardingProviderWrapped from "~/renderer/components/PostOnboardingHub/logic/PostOnboardingProviderWrapped";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import SectionDeveloper from "~/renderer/screens/settings/sections/Developer";
import { render, screen, withFlagOverrides } from "tests/testSetup";

const NOW = new Date("2026-01-02T03:04:05.000Z");
const TOOL_ROUTE = "/settings/developer/post-onboarding-qa";

function CurrentPath() {
  return <span data-testid="current-path">{useLocation().pathname}</span>;
}

function LegacySettings() {
  return (
    <Routes>
      <Route path="developer/*" element={<SectionDeveloper />} />
    </Routes>
  );
}

function renderPostOnboardingTool(initialRoute = TOOL_ROUTE) {
  return render(
    <PostOnboardingProviderWrapped>
      <Routes>
        <Route path="/settings/*" element={<SettingsRoute legacySettings={<LegacySettings />} />} />
        <Route path="/post-onboarding" element={<span>Post onboarding hub</span>} />
      </Routes>
      <CurrentPath />
    </PostOnboardingProviderWrapped>,
    {
      initialRoute,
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
  it("opens from Features and flows of the Debug hub, and goes back to it", async () => {
    const { user } = renderPostOnboardingTool("/settings/debug/featuresAndFlows");

    await user.click(screen.getByTestId("settings-debug-entry-postOnboarding"));

    expect(screen.getByTestId("current-path")).toHaveTextContent(TOOL_ROUTE);
    expect(screen.getByTestId("settings-debug-post-onboarding")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Back"));

    expect(screen.getByTestId("current-path")).toHaveTextContent(
      "/settings/debug/featuresAndFlows",
    );
  });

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
});
