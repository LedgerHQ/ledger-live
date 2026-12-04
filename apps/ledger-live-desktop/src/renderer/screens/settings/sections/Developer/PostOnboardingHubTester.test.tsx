/**
 * @jest-environment jsdom
 */
import React from "react";
import { initialState as postOnboardingInitialState } from "@ledgerhq/live-common/postOnboarding/reducer";
import { render, screen } from "tests/testSetup";
import { INITIAL_STATE as settingsInitialState } from "~/renderer/reducers/settings";
import PostOnboardingHubTester from "./PostOnboardingHubTester";

const now = new Date("2026-01-02T03:04:05.000Z");

describe("PostOnboardingHubTester", () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(now);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should set and reset the onboarding date from the debug actions", async () => {
    const { store, user } = render(<PostOnboardingHubTester />, {
      initialState: {
        settings: settingsInitialState,
        postOnboarding: {
          ...postOnboardingInitialState,
          onboardingDate: null,
        },
      },
      userEventOptions: { advanceTimers: jest.advanceTimersByTime },
    });

    expect(screen.getByText("Current: null")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Set to today" }));
    expect(store.getState().postOnboarding.onboardingDate).toBe(now.toISOString());

    await user.click(screen.getByRole("button", { name: "Reset to null" }));
    expect(store.getState().postOnboarding.onboardingDate).toBe(null);
  });
});
