import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import PostOnboardingDebugScreen from "./PostOnboardingDebugScreen";

const mockPort = {
  onboardingDate: null,
  startPostOnboarding: jest.fn(),
  setOnboardingDate: jest.fn(),
  openHub: jest.fn(),
  setRecoverState: jest.fn(),
};

jest.mock(
  "LLM/features/Settings/sections/debug/PostOnboardingTool/usePostOnboardingToolAdapter",
  () => ({
    usePostOnboardingToolAdapter: () => mockPort,
    useStartPostOnboardingWithPortfolioFallback: () => jest.fn(),
  }),
);

jest.mock(
  "~/components/SafeAreaView",
  () =>
    ({ children }: { children: React.ReactNode }) =>
      children,
);

jest.mock("~/components/SettingsRow", () => {
  const { Text } = require("react-native");
  return ({ title, desc, onPress }: { title: string; desc?: string; onPress?: () => void }) => (
    <Text onPress={onPress}>{`${title} ${desc ?? ""}`}</Text>
  );
});

const now = new Date("2026-01-02T03:04:05.000Z");

describe("PostOnboardingDebugScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(now);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("sets and resets the onboarding date through the post-onboarding tool adapter", () => {
    render(<PostOnboardingDebugScreen />);

    expect(screen.getByText(/Current: null/)).toBeTruthy();

    fireEvent.press(screen.getByText(/onboardingDate - Set to today/));
    fireEvent.press(screen.getByText(/onboardingDate - Reset to null/));

    expect(mockPort.setOnboardingDate).toHaveBeenNthCalledWith(1, now);
    expect(mockPort.setOnboardingDate).toHaveBeenNthCalledWith(2, null);
  });
});
