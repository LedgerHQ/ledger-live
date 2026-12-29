import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { act, render, screen } from "@tests/test-renderer";
import type { AgentDetailProps } from "@features/flow-agent-intent-agent-detail";
import type { AgentEnrollmentProps } from "@features/flow-agent-intent-agents";
import { NavigatorName, ScreenName } from "~/const";
import { AgentIntentNavigator } from "../Navigator";

const mockAgentPage = jest.fn<null, [AgentDetailProps]>();
const mockReviewPage = jest.fn<null, [AgentEnrollmentProps]>();

jest.mock("@features/flow-agent-intent-agent-detail", () => ({
  ...jest.requireActual("@features/flow-agent-intent-agent-detail"),
  AgentDetail: (props: AgentDetailProps) => mockAgentPage(props),
}));
jest.mock("@features/flow-agent-intent-agents", () => ({
  ...jest.requireActual("@features/flow-agent-intent-agents"),
  AgentEnrollment: (props: AgentEnrollmentProps) => mockReviewPage(props),
}));

const Stack = createNativeStackNavigator();

function renderScreen(name: ScreenName, params: Record<string, string>) {
  render(
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name={NavigatorName.AgentIntent}
        component={AgentIntentNavigator}
        initialParams={{ screen: name, params }}
      />
    </Stack.Navigator>,
  );
}

// The app's Reanimated mock ignores scroll events, so the pages write a collapsed scroll themselves.
describe("Agent Intent top bar", () => {
  it("should collapse with the agent page", () => {
    mockAgentPage.mockImplementation(({ scrollY, onTitleChange }) => {
      scrollY?.set(120);
      React.useEffect(() => onTitleChange("Rebalancer", "agent-mark:v1:2:1"), [onTitleChange]);
      return null;
    });

    renderScreen(ScreenName.AgentIntentAgent, { agentPubkey: `03${"ab".repeat(32)}` });

    expect(screen.getByTestId("agent-intent-top-bar-title")).toHaveStyle({
      transform: [{ translateY: -6 }, { scale: 0.8 }],
    });
    expect(screen.getByTestId("agent-intent-top-bar-button")).toHaveStyle({
      transform: [{ translateY: -6 }],
    });
  });

  it("should tell the agent page when another screen covers it", () => {
    mockAgentPage.mockReset().mockReturnValue(null);
    renderScreen(ScreenName.AgentIntentAgent, { agentPubkey: `03${"ab".repeat(32)}` });
    expect(mockAgentPage.mock.lastCall?.[0].isFocused).toBe(true);

    act(() => mockAgentPage.mock.lastCall?.[0].onViewHistory?.());

    expect(mockAgentPage.mock.lastCall?.[0].isFocused).toBe(false);
  });

  it("should lift the back button with the enrollment review", () => {
    mockReviewPage.mockImplementation(({ scrollY }) => {
      scrollY?.set(120);
      return null;
    });

    renderScreen(ScreenName.AgentIntentEnrollment, {});

    expect(screen.getByTestId("agent-intent-top-bar-button")).toHaveStyle({
      transform: [{ translateY: -6 }],
    });
  });
});
