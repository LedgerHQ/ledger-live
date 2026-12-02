import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { track } from "@shared/analytics";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { server } from "@tests/server";
import { NavigatorName, ScreenName } from "~/const";
import agentIntentHandlers from "~/mocks/agentIntent/handler";
import { ManageAgentsButton } from "LLM/features/MyWallet/views/ManageAgentsButton";
import { AgentIntentNavigator, AgentIntentTabNavigator } from "../Navigator";

const Stack = createNativeStackNavigator();

function renderFromMyWallet(profile: boolean, newBadge = false) {
  return render(
    <Stack.Navigator>
      <Stack.Screen name={ScreenName.MyWallet} component={ManageAgentsButton} />
      <Stack.Screen name={NavigatorName.AgentIntent} component={AgentIntentNavigator} />
    </Stack.Navigator>,
    {
      overrideInitialState: withFlagOverrides({
        agentIntent: { enabled: true, params: { navBar: false, profile, newBadge } },
      }),
    },
  );
}

describe("Agent Intent", () => {
  const initialMswEnabled = process.env.MSW_ENABLED;

  beforeEach(() => {
    process.env.MSW_ENABLED = "true";
    server.use(...agentIntentHandlers);
  });

  afterAll(() => {
    process.env.MSW_ENABLED = initialMswEnabled;
  });

  afterEach(() => {
    jest.mocked(track).mockClear();
  });

  describe("entry points", () => {
    it("should open the agents from the My Wallet card and track the profile source", async () => {
      const { user } = renderFromMyWallet(true);

      await user.press(screen.getByText("Manage your agents"));

      expect(await screen.findByText("Oscar’s agent")).toBeVisible();
      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ button: "agent_intent", source: "profile" }),
      );
    });

    it.each([true, false])(
      "should show the new badge and track it when the flag newBadge is %s",
      async newBadge => {
        const { user } = renderFromMyWallet(true, newBadge);

        expect(screen.queryByTestId("manage-agents-card-new-badge") !== null).toBe(newBadge);

        await user.press(screen.getByText("Manage your agents"));

        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          expect.objectContaining({ button: "agent_intent", newBadge }),
        );
      },
    );

    it("should hide the My Wallet card when the profile entry point is off", () => {
      renderFromMyWallet(false);

      expect(screen.queryByText("Manage your agents")).toBeNull();
    });

    it("should render the agents in the Agents tab", async () => {
      render(<AgentIntentTabNavigator />);

      expect(await screen.findByText("Oscar’s agent")).toBeVisible();
    });
  });

  describe("without an Agent Intent backend", () => {
    it("should keep the placeholder in the Agents tab", async () => {
      process.env.MSW_ENABLED = "false";
      render(<AgentIntentTabNavigator />);

      expect(await screen.findByTestId("agent-intent-placeholder")).toBeVisible();
      expect(screen.queryByText("Oscar’s agent")).toBeNull();
    });
  });

  describe("agents", () => {
    it("should list the agents with an add button", async () => {
      render(<AgentIntentNavigator />);

      expect(await screen.findByText("Oscar’s agent")).toBeVisible();
      expect(screen.getByText("Treasury agent")).toBeVisible();
      expect(await screen.findAllByRole("button", { name: "Add an agent" })).not.toHaveLength(0);
    });
  });
});
