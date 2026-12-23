import React from "react";
import { Linking } from "react-native";
import { http, HttpResponse } from "msw";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { track } from "@shared/analytics";
import { copyToClipboard } from "@shared/clipboard";
import { render, screen, waitFor, within, withFlagOverrides } from "@tests/test-renderer";
import { server } from "@tests/server";
import { NavigatorName, ScreenName } from "~/const";
import { urls } from "~/utils/urls";
import agentIntentHandlers from "~/mocks/agentIntent/handler";
import { agentIntents } from "~/mocks/agentIntent/data";
import { ManageAgentsButton } from "LLM/features/MyWallet/views/ManageAgentsButton";
import { AgentIntentNavigator, AgentIntentTabNavigator } from "../Navigator";
import { AGENT_INTENT_MOCK_BFF_URL } from "../agentIntentBffUrl";

jest.mock("@shared/clipboard", () => ({
  ...jest.requireActual("@shared/clipboard"),
  copyToClipboard: jest.fn().mockResolvedValue(true),
}));

const Stack = createNativeStackNavigator();

const swapIntent = agentIntents[1];

const PROVIDER_ICONS_URL = "https://cdn.live.ledger.com/icons/providers/boxed/*";
const PROVIDER_ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" />';

const providerIconHandler = http.get(
  PROVIDER_ICONS_URL,
  () => new HttpResponse(PROVIDER_ICON_SVG, { headers: { "Content-Type": "image/svg+xml" } }),
);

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
    server.use(...agentIntentHandlers, providerIconHandler);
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

      expect(await screen.findByText("Oscar\u2019s agent")).toBeVisible();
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

      expect(await screen.findByText("Oscar\u2019s agent")).toBeVisible();
    });
  });

  describe("without an Agent Intent backend", () => {
    it("should keep the placeholder in the Agents tab", async () => {
      process.env.MSW_ENABLED = "false";
      render(<AgentIntentTabNavigator />);

      expect(await screen.findByTestId("agent-intent-placeholder")).toBeVisible();
      expect(screen.queryByText("Oscar\u2019s agent")).toBeNull();
    });
  });

  describe("agents", () => {
    let openURL: jest.SpyInstance;

    beforeEach(() => {
      openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    });

    afterEach(() => {
      openURL.mockRestore();
    });

    it("should list the agents with an add button", async () => {
      render(<AgentIntentNavigator />);

      expect(await screen.findByText("Oscar\u2019s agent")).toBeVisible();
      expect(screen.getByText("Treasury agent")).toBeVisible();
      expect(await screen.findAllByRole("button", { name: "Add an agent" })).not.toHaveLength(0);
    });

    it("should present the agents, prompt, examples and guide when the list is empty", async () => {
      server.use(
        http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () => HttpResponse.json([])),
      );
      render(<AgentIntentNavigator />);

      expect(await screen.findByText("Use your agents in Ledger Wallet")).toBeVisible();
      expect(screen.getByTestId("agent-intent-empty-prompt")).toHaveTextContent(
        new URL(urls.agentIntentApp).host,
        { exact: false },
      );
      expect(screen.getByText("Claude Code")).toBeVisible();
      expect(screen.getByText("Analyze my portfolio")).toBeVisible();
      expect(screen.getByText("How it works")).toBeVisible();
      expect(await screen.findAllByRole("button", { name: "Add an agent" })).not.toHaveLength(0);
    });

    it("should copy an example prompt from the empty list", async () => {
      server.use(
        http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () => HttpResponse.json([])),
      );
      const { user, store } = render(<AgentIntentNavigator />);

      await user.press(await screen.findByLabelText("Copy the Analyze my portfolio prompt"));

      expect(copyToClipboard).toHaveBeenCalledWith(
        expect.stringContaining("Analyze my portfolio allocation"),
      );
      expect(store.getState().toasts.toasts).toEqual([
        expect.objectContaining({ id: "agent-intent-prompt-copied", title: "Prompt copied" }),
      ]);
    });

    it("should explain Ledger Sync each time its card opens from the empty list", async () => {
      server.use(
        http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () => HttpResponse.json([])),
      );
      const { user } = render(<AgentIntentNavigator />);

      const explanation =
        "Ledger Agent Intent uses Ledger Sync to securely retrieve your crypto accounts.";
      const cardTitle = await screen.findByText("Ledger Agent Intent relies on Ledger Sync");

      await user.press(cardTitle);
      expect(await screen.findByText(explanation)).toBeVisible();

      await user.press(screen.getByText("Ledger Agent Intent relies on Ledger Sync"));
      expect(screen.queryByText(explanation)).toBeNull();

      await user.press(screen.getByText("Ledger Agent Intent relies on Ledger Sync"));
      expect(await screen.findByText(explanation)).toBeVisible();
      expect(screen.getByText("First time using Ledger Sync?")).toBeVisible();
    });

    it("should go back from the agents with Close when they cannot be loaded", async () => {
      server.use(
        http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () =>
          HttpResponse.json({}, { status: 500 }),
        ),
      );
      const { user } = renderFromMyWallet(true);

      await user.press(screen.getByText("Manage your agents"));
      await user.press(await screen.findByRole("button", { name: "Close" }));

      await waitFor(() => expect(screen.queryByText("Try again")).toBeNull());
      expect(screen.getByText("Manage your agents")).toBeVisible();
    });

    it("should keep the Agents tab open when its agents cannot be loaded", async () => {
      server.use(
        http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () =>
          HttpResponse.json({}, { status: 500 }),
        ),
      );
      render(<AgentIntentTabNavigator />);

      expect(await screen.findByRole("button", { name: "Try again" })).toBeVisible();
      expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    });

    it("should open the setup guide from the security model of the empty list", async () => {
      server.use(
        http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () => HttpResponse.json([])),
      );
      const { user } = render(<AgentIntentNavigator />);

      await user.press(await screen.findByText("Ledger Agent Intent security model"));
      await user.press(await screen.findByText("See how it works"));

      expect(openURL).toHaveBeenCalledWith(urls.agentIntentSetup);
      expect(openURL).toHaveBeenCalledTimes(1);
    });

    it("should confirm the copied prompt from the empty list", async () => {
      server.use(
        http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () => HttpResponse.json([])),
      );
      const { user, store } = render(<AgentIntentNavigator />);

      await user.press(await screen.findByTestId("agent-intent-copy-prompt"));

      expect(store.getState().toasts.toasts).toEqual([
        expect.objectContaining({ id: "agent-intent-prompt-copied", title: "Prompt copied" }),
      ]);
    });

    it("should not confirm the prompt when the copy fails", async () => {
      jest.mocked(copyToClipboard).mockResolvedValueOnce(false);
      server.use(
        http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () => HttpResponse.json([])),
      );
      const { user, store } = render(<AgentIntentNavigator />);

      await user.press(await screen.findByTestId("agent-intent-copy-prompt"));

      expect(copyToClipboard).toHaveBeenCalled();
      expect(store.getState().toasts.toasts).toEqual([]);
    });

    it("should open an agent and list its pending proposals", async () => {
      const { user } = render(<AgentIntentNavigator />);

      await user.press(await screen.findByText("Oscar\u2019s agent"));

      expect(await screen.findByText("Swap ETH / USDC")).toBeVisible();
      expect(screen.getByText("Send SOL")).toBeVisible();
    });

    it("should keep the agent's name in the top bar, with its small image and the back button", async () => {
      const { user } = render(<AgentIntentNavigator />);

      await user.press(await screen.findByText("Oscar\u2019s agent"));
      await screen.findByText("Swap ETH / USDC");

      const topBarTitle = screen.getByTestId("agent-intent-top-bar-title");
      expect(within(topBarTitle).getByTestId("navigation-header-title")).toHaveTextContent(
        "Oscar\u2019s agent",
      );
      expect(
        within(topBarTitle).getByTestId("agent-intent-avatar", { includeHiddenElements: true }),
      ).toBeOnTheScreen();

      await user.press(screen.getByTestId("navigation-header-back-button"));

      await waitFor(() => expect(screen.queryByTestId("agent-intent-top-bar-title")).toBeNull());
    });

    it("should keep the same back button when the agent's profile loads", async () => {
      let loadProfile = () => {};
      const profileLoaded = new Promise<void>(resolve => {
        loadProfile = resolve;
      });
      server.use(
        http.get("*/v1/agent-profiles/:agentPubkey", async () => {
          await profileLoaded;
        }),
      );
      const { user } = render(<AgentIntentNavigator />);
      await user.press(await screen.findByText("Oscar\u2019s agent"));
      const backButton = await screen.findByTestId("navigation-header-back-button");
      expect(screen.queryByTestId("agent-intent-top-bar-title")).toBeNull();

      loadProfile();
      await screen.findByTestId("agent-intent-top-bar-title");

      expect(screen.getByTestId("navigation-header-back-button")).toBe(backButton);
    });

    it("should open a proposal of an agent", async () => {
      const { user } = render(<AgentIntentNavigator />);

      await user.press(await screen.findByText("Oscar\u2019s agent"));
      await user.press(await screen.findByTestId(`agent-intent-row-${swapIntent.id}`));

      expect(await screen.findByText("1,643.31 USDC")).toBeVisible();
      expect(screen.getByText("with 1inch")).toBeVisible();
    });

    it("should copy the setup prompt and open the guide from the add agent screen", async () => {
      const { user, store } = render(<AgentIntentNavigator />);
      const [addAgent] = await screen.findAllByRole("button", { name: "Add an agent" });

      await user.press(addAgent);
      await user.press(await screen.findByTestId("agent-intent-copy-prompt"));
      await user.press(screen.getByText("See how it works"));

      expect(copyToClipboard).toHaveBeenCalledWith(
        expect.stringContaining(new URL(urls.agentIntentApp).host),
      );
      expect(store.getState().toasts.toasts).toEqual([
        expect.objectContaining({ id: "agent-intent-prompt-copied", title: "Prompt copied" }),
      ]);
      expect(openURL).toHaveBeenCalledWith(urls.agentIntentSetup);
    });
  });
});
