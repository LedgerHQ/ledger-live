import React, { useState } from "react";
import { BackHandler } from "react-native";
import {
  act,
  fireEvent,
  renderHook,
  screen,
  userEvent,
  waitFor,
  within,
} from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import {
  AGENT_PROFILES_URL,
  agentIntentErrorResponse,
  listenToAgentIntentApi,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import { mockAgentProfileRecord } from "@domain/entity-agent-intent/schema.mock";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { Agents } from "./Agents";
import type { AgentsProps, ConnectLedgerOutcome } from "./types";
import { useExistingAgents } from "./useExistingAgents";
import { buildAgentSetupPrompt } from "../../agentSetupPrompt";

const AGENT_APP_URL = "https://app.agents.ledger.com";

const profile = mockAgentProfileRecord({
  profile: {
    name: "Oscar\u2019s agent",
    description: "d",
    source: "openclaw",
    iconRef: "agent-mark:v1:1:1",
  },
  createdAt: "2026-04-16T09:00:00Z",
});
const enrolledLater = mockAgentProfileRecord({
  agentPubkey: "02b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1",
  profile: { name: "Enrolled from the web", description: "d", source: "openclaw" },
  createdAt: "2026-05-01T09:00:00Z",
});
const listProfiles = jest.fn<Response, []>();

const server = listenToAgentIntentApi();

const headerBackdrop = () => screen.getByTestId("agent-intent-header-backdrop");

function pullToRefresh(scrollViewTestId: string) {
  const { refreshControl } = screen.getByTestId(scrollViewTestId).props;
  act(() => refreshControl.props.onRefresh());
  return () => screen.getByTestId(scrollViewTestId).props.refreshControl.props.refreshing;
}

function renderAgents(overrides: Partial<AgentsProps> = {}) {
  const props = {
    canListAgents: true,
    isLoadingIdentity: false,
    onConnectLedger: jest.fn(() => Promise.resolve<ConnectLedgerOutcome>("cancelled")),
    agentAppUrl: AGENT_APP_URL,
    onOpenAgent: jest.fn(),
    onCopyPrompt: jest.fn(),
    onHowItWorks: jest.fn(),
    onStatusChange: jest.fn(),
    ...overrides,
  };
  renderWithProviders(<Agents {...props} />);
  return props;
}

type ConnectLedger = AgentsProps["onConnectLedger"];

const introSheet = () => screen.getByTestId("agent-intent-existing-agents-sheet");
const noAgentsFoundSheet = () => screen.getByTestId("agent-intent-no-agents-found-sheet");

/** Like the app: the wallet can list the agents once the Ledger is connected. */
function renderWithoutIdentity(outcomes: readonly ConnectLedgerOutcome[]) {
  const onCopyPrompt = jest.fn();
  const connect = jest.fn<ReturnType<ConnectLedger>, Parameters<ConnectLedger>>();
  for (const outcome of outcomes) connect.mockResolvedValueOnce(outcome);
  function App() {
    const [canListAgents, setCanListAgents] = useState(false);
    const onConnectLedger: ConnectLedger = async attempt => {
      const outcome = await connect(attempt);
      setCanListAgents(outcome === "connected");
      return outcome;
    };
    return (
      <Agents
        canListAgents={canListAgents}
        isLoadingIdentity={false}
        onConnectLedger={onConnectLedger}
        agentAppUrl={AGENT_APP_URL}
        onOpenAgent={jest.fn()}
        onCopyPrompt={onCopyPrompt}
        onHowItWorks={jest.fn()}
        onStatusChange={jest.fn()}
      />
    );
  }
  renderWithProviders(<App />);
  return { connect, onCopyPrompt, user: userEvent.setup() };
}

const existingAgentsOf = (hasAgents: boolean) => ({
  onConnectLedger: () => Promise.resolve<ConnectLedgerOutcome>("connected"),
  canListAgents: true,
  hasAgents,
  hasNoAgents: !hasAgents,
  onCopyPrompt: jest.fn(),
});

describe("Agents (Native)", () => {
  beforeEach(() => {
    listProfiles.mockReset().mockImplementation(() => HttpResponse.json([profile]));
    server.use(http.get(AGENT_PROFILES_URL, listProfiles));
  });

  it("should show a placeholder while the agents load", () => {
    renderAgents();

    expect(screen.getByTestId("agent-intent-loading")).toBeVisible();
  });

  it("should list the agents of the user", async () => {
    renderAgents();

    expect(await screen.findByText("Oscar\u2019s agent")).toBeVisible();
    expect(screen.getByText("OpenClaw \u00b7 Active since 16 Apr 2026")).toBeVisible();
  });

  it("should list the oldest agent first, whatever order the service returns", async () => {
    const newer = mockAgentProfileRecord({
      agentPubkey: "02b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90a1",
      profile: { name: "Newer agent", description: "d", source: "openclaw" },
      createdAt: "2026-05-01T09:00:00Z",
    });
    listProfiles.mockImplementation(() => HttpResponse.json([newer, profile]));
    renderAgents();

    await screen.findByText("Newer agent");

    expect(screen.getAllByTestId(/^agent-intent-agent-/).map(card => card.props.testID)).toEqual([
      `agent-intent-agent-${profile.agentPubkey}`,
      `agent-intent-agent-${newer.agentPubkey}`,
    ]);
  });

  it("should open an agent when its card is pressed", async () => {
    const user = userEvent.setup();
    const { onOpenAgent } = renderAgents();

    await user.press(await screen.findByTestId(`agent-intent-agent-${profile.agentPubkey}`));

    expect(onOpenAgent).toHaveBeenCalledWith(profile.agentPubkey, "Oscar\u2019s agent");
    expect(onOpenAgent).toHaveBeenCalledTimes(1);
  });

  it("should draw the agent mark of its profile", async () => {
    renderAgents();

    expect(await screen.findByTestId("agent-intent-avatar")).toBeVisible();
  });

  it("should report what the page shows as the list loads", async () => {
    const { onStatusChange } = renderAgents();
    expect(onStatusChange).toHaveBeenLastCalledWith("loading");

    await screen.findByText("Oscar\u2019s agent");

    expect(onStatusChange).toHaveBeenLastCalledWith("ready");
  });

  it("should report an error when the agents cannot be loaded", async () => {
    listProfiles.mockImplementation(() => agentIntentErrorResponse(500, "Boom"));
    const { onStatusChange } = renderAgents();

    await screen.findByText("Try again");

    expect(onStatusChange).toHaveBeenLastCalledWith("error");
  });

  it("should show the landing page without reading the list while the wallet has no identity", async () => {
    const { onStatusChange } = renderAgents({ canListAgents: false });

    expect(await screen.findByText("Use your agents in Ledger Wallet")).toBeVisible();
    expect(onStatusChange).toHaveBeenLastCalledWith("empty");
    expect(pullToRefresh("agent-intent-empty")()).toBe(false);
    expect(listProfiles).not.toHaveBeenCalled();
  });

  it("should report the empty state until the first agent is registered", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const { onStatusChange } = renderAgents();

    await screen.findByText("Use your agents in Ledger Wallet");
    expect(onStatusChange).toHaveBeenLastCalledWith("empty");
  });

  describe("existing agents", () => {
    type User = ReturnType<typeof userEvent.setup>;
    const openIntro = async (user: User) => {
      await user.press(screen.getByText("Already have agents? Connect your Ledger"));
      expect(introSheet()).toBeExpanded();
      expect(screen.getByText("Already have agents?")).toBeVisible();
    };
    const connectDevice = (user: User) => user.press(screen.getByText("Connect device"));

    it("should list the agents of the connected Ledger", async () => {
      const { user, connect } = renderWithoutIdentity(["connected"]);

      await openIntro(user);
      await connectDevice(user);

      expect(await screen.findByText("Oscar\u2019s agent")).toBeVisible();
      expect(connect).toHaveBeenCalledTimes(1);
      expect(screen.queryByText("No agents found")).toBeNull();
    });

    it("should stay on the landing page with Not now", async () => {
      const { user, connect } = renderWithoutIdentity([]);

      await openIntro(user);
      await user.press(screen.getByText("Not now"));

      expect(introSheet()).toBeCollapsed();
      expect(screen.getByText("Use your agents in Ledger Wallet")).toBeVisible();
      expect(connect).not.toHaveBeenCalled();
    });

    it.each([
      ["failed", "Something went wrong", "Try again"],
      [
        "wrong-ledger",
        "Connect the same Ledger device you used for enabling Ledger Sync",
        "Connect another Ledger",
      ],
    ] as const)(
      "should show the error of a %s outcome, then retry the same attempt",
      async (failure, title, retry) => {
        const { user, connect } = renderWithoutIdentity([failure, "connected"]);
        await openIntro(user);
        await connectDevice(user);
        expect(await screen.findByText(title)).toBeVisible();

        await user.press(screen.getByText(retry));

        expect(await screen.findByText("Oscar\u2019s agent")).toBeVisible();
        expect(connect.mock.calls).toEqual([["new"], ["retry"]]);
      },
    );

    it("should drop the failure when the wallet gets an identity elsewhere", async () => {
      const failing = {
        ...existingAgentsOf(false),
        canListAgents: false,
        onConnectLedger: () => Promise.resolve<ConnectLedgerOutcome>("failed"),
      };
      const { result, rerender } = renderHook(useExistingAgents, { initialProps: failing });
      await act(async () => result.current.onConnectLedger());
      expect(result.current.failure).toBe("failed");

      rerender({ ...failing, canListAgents: true });

      expect(result.current.failure).toBeUndefined();
    });

    it("should come back to the landing page from a failure with Close", async () => {
      const { user } = renderWithoutIdentity(["failed"]);
      await openIntro(user);
      await connectDevice(user);
      await screen.findByText("Something went wrong");

      await user.press(screen.getByText("Close"));

      expect(screen.getByText("Use your agents in Ledger Wallet")).toBeVisible();
    });

    it("should come back to the landing page when the user cancelled", async () => {
      const { user, connect } = renderWithoutIdentity(["cancelled"]);

      await openIntro(user);
      await connectDevice(user);

      expect(connect).toHaveBeenCalledTimes(1);
      expect(introSheet()).toBeCollapsed();
      expect(screen.getByText("Use your agents in Ledger Wallet")).toBeVisible();
      expect(listProfiles).not.toHaveBeenCalled();
    });

    it("should offer the prompt when the connected Ledger has no agents", async () => {
      listProfiles.mockImplementation(() => HttpResponse.json([]));
      const { user, onCopyPrompt } = renderWithoutIdentity(["connected"]);

      await openIntro(user);
      await connectDevice(user);
      expect(await screen.findByText("No agents found")).toBeVisible();
      await user.press(screen.getByTestId("agent-intent-no-agents-found-copy"));

      expect(onCopyPrompt).toHaveBeenCalledWith(buildAgentSetupPrompt(AGENT_APP_URL));
      expect(noAgentsFoundSheet()).toBeCollapsed();
    });

    it("should connect another Ledger when the first one has no agents", async () => {
      listProfiles.mockImplementation(() => HttpResponse.json([]));
      const { user, connect } = renderWithoutIdentity(["connected", "cancelled"]);

      await openIntro(user);
      await connectDevice(user);
      await user.press(await screen.findByText("Try another Ledger"));

      expect(connect.mock.calls).toEqual([["new"], ["new"]]);
      expect(noAgentsFoundSheet()).toBeCollapsed();
    });

    it("should not say that no agents were found when no Ledger was connected", async () => {
      listProfiles.mockImplementation(() => HttpResponse.json([]));
      renderAgents();

      expect(await screen.findByText("Use your agents in Ledger Wallet")).toBeVisible();
      expect(noAgentsFoundSheet()).toBeCollapsed();
    });

    it("should not say that no agents were found once the last loaded agent is removed", async () => {
      const { result, rerender } = renderHook(useExistingAgents, {
        initialProps: existingAgentsOf(false),
      });
      await act(async () => result.current.onConnectLedger());
      expect(result.current.isNoAgentsFoundOpen).toBe(true);

      rerender(existingAgentsOf(true));
      rerender(existingAgentsOf(false));

      expect(result.current.isNoAgentsFoundOpen).toBe(false);
    });

    it("should keep the sheet of the connected Ledger when the first sheet closes late", async () => {
      const { result } = renderHook(useExistingAgents, { initialProps: existingAgentsOf(false) });
      act(() => result.current.onOpenIntro());
      await act(async () => result.current.onConnectLedger());

      act(() => result.current.onCloseIntro());

      expect(result.current.isNoAgentsFoundOpen).toBe(true);
    });

    it("should reopen the first sheet after it was dismissed", async () => {
      const { user } = renderWithoutIdentity([]);
      await openIntro(user);

      await user.press(screen.getByTestId("agent-intent-existing-agents-sheet-dismiss"));

      expect(introSheet()).toBeCollapsed();
      await openIntro(user);
    });

    it("should dismiss the sheet of a Ledger without agents", async () => {
      listProfiles.mockImplementation(() => HttpResponse.json([]));
      const { user } = renderWithoutIdentity(["connected"]);
      await openIntro(user);
      await connectDevice(user);
      await screen.findByText("No agents found");

      await user.press(screen.getByTestId("agent-intent-no-agents-found-sheet-dismiss"));

      expect(noAgentsFoundSheet()).toBeCollapsed();
    });

    it("should close the sheet, not the page, with the Android back button", async () => {
      const addEventListener = jest.spyOn(BackHandler, "addEventListener").mockClear();
      const { user } = renderWithoutIdentity([]);
      expect(addEventListener).not.toHaveBeenCalled();
      await openIntro(user);
      const [, onBackPress] = addEventListener.mock.calls.at(-1) ?? [];

      let isHandled: boolean | null | undefined;
      act(() => {
        isHandled = onBackPress?.({ type: "hardwareBackPress", timeStamp: 0 });
      });

      expect(isHandled).toBe(true);
      expect(introSheet()).toBeCollapsed();
      addEventListener.mockRestore();
    });

    it("should show the loading page while the wallet loads its new identity", () => {
      renderAgents({ canListAgents: false, isLoadingIdentity: true });

      expect(screen.getByTestId("agent-intent-loading")).toBeVisible();
    });
  });

  it("should tell how many agents could not be read", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([profile, { agentPubkey: 12 }]));
    renderAgents();

    expect(await screen.findByText("1 agent could not be displayed.")).toBeVisible();
    expect(screen.getByText("Oscar\u2019s agent")).toBeVisible();
  });

  it("should report unreadable agents instead of the empty state when none can be read", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([{ agentPubkey: 12 }]));
    renderAgents();

    expect(await screen.findByText("1 agent could not be displayed.")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-empty")).toBeNull();
  });

  it("should present agents, the setup prompt and examples when the user has none", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    renderAgents();

    expect(await screen.findByText("Use your agents in Ledger Wallet")).toBeVisible();
    expect(screen.getByText(buildAgentSetupPrompt(AGENT_APP_URL))).toBeVisible();
    expect(screen.getByText("What it can do")).toBeVisible();
    expect(screen.getAllByTestId(/^agent-intent-example-/)).toHaveLength(6);
    expect(screen.getByText("Read-only")).toBeVisible();
    expect(screen.getAllByText("Needs approval")).toHaveLength(5);
    expect(screen.getByText("How it works")).toBeVisible();
    expect(screen.getByText("Agent proposes. You decide")).toBeVisible();
  });

  it("should show the agent logos without names, as decoration", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    renderAgents();
    await screen.findByTestId("agent-intent-empty");

    const hidden = { includeHiddenElements: true };
    const collage = screen.getByTestId("agent-intent-logo-collage", hidden);
    expect(collage).toHaveProp("importantForAccessibility", "no-hide-descendants");
    for (const source of [
      "openclaw",
      "muse",
      "hermes",
      "claude-duet",
      "openai-dots",
      "grok-bot",
      "claude-code",
      "codex",
    ]) {
      expect(
        within(collage).getByTestId(`agent-intent-source-logo-${source}`, hidden),
      ).toBeOnTheScreen();
    }
    expect(screen.queryByText("Claude Code", hidden)).toBeNull();
  });

  it("should keep the list below a transparent header", async () => {
    renderAgents({ headerHeight: 108 });
    await screen.findByText("Oscar\u2019s agent");

    expect(screen.getByTestId("agent-intent-agents-page")).toHaveStyle({ marginTop: 108 });
  });

  it("should cover the content that scrolls behind the header", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    renderAgents({ headerHeight: 108 });
    const page = await screen.findByTestId("agent-intent-empty");
    expect(headerBackdrop()).toHaveStyle({ height: 108, opacity: 0 });

    fireEvent.scroll(page, { nativeEvent: { contentOffset: { y: 40 } } });
    expect(headerBackdrop()).toHaveStyle({ opacity: 1 });

    fireEvent.scroll(page, { nativeEvent: { contentOffset: { y: 0 } } });
    expect(headerBackdrop()).toHaveStyle({ opacity: 0 });
  });

  it("should copy the prompt of the empty state", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const user = userEvent.setup();
    const { onCopyPrompt } = renderAgents();

    await user.press(await screen.findByTestId("agent-intent-copy-prompt"));

    expect(onCopyPrompt).toHaveBeenCalledWith(buildAgentSetupPrompt(AGENT_APP_URL));
    expect(onCopyPrompt).toHaveBeenCalledTimes(1);
  });

  it("should show the setup prompt in full and shorten it again", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const user = userEvent.setup();
    renderAgents();
    const prompt = await screen.findByTestId("agent-intent-empty-prompt");
    expect(prompt).toHaveProp("numberOfLines", 3);

    await user.press(screen.getByText("Show more"));
    expect(screen.getByTestId("agent-intent-empty-prompt")).not.toHaveProp("numberOfLines", 3);

    await user.press(screen.getByText("Show less"));
    expect(screen.getByTestId("agent-intent-empty-prompt")).toHaveProp("numberOfLines", 3);
  });

  it("should show the example prompts without copy buttons before the first agent", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    renderAgents();

    expect(await screen.findByTestId("agent-intent-example-buyGiftCard")).toBeVisible();
    expect(screen.queryByLabelText("Copy the Buy a gift card prompt")).toBeNull();
  });

  it("should expand one guide card at a time", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const user = userEvent.setup();
    renderAgents();
    const securityModel = await screen.findByTestId("agent-intent-guide-security-model");
    const ledgerSync = screen.getByTestId("agent-intent-guide-ledger-sync");
    expect(securityModel).toHaveProp("expanded", false);
    expect(ledgerSync).toHaveProp("expanded", false);

    await user.press(securityModel);
    expect(screen.getByTestId("agent-intent-guide-security-model")).toHaveProp("expanded", true);

    await user.press(screen.getByTestId("agent-intent-guide-ledger-sync"));
    expect(screen.getByTestId("agent-intent-guide-security-model")).toHaveProp("expanded", false);
    expect(screen.getByTestId("agent-intent-guide-ledger-sync")).toHaveProp("expanded", true);

    await user.press(screen.getByTestId("agent-intent-guide-ledger-sync"));
    expect(screen.getByTestId("agent-intent-guide-ledger-sync")).toHaveProp("expanded", false);
  });

  it("should show the Ledger Sync explanation each time its card is opened", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const user = userEvent.setup();
    renderAgents();
    const ledgerSync = await screen.findByTestId("agent-intent-guide-ledger-sync");
    expect(screen.queryByText("Already activated Ledger Sync?")).toBeNull();

    await user.press(ledgerSync);
    expect(screen.getByText("Already activated Ledger Sync?")).toBeVisible();

    await user.press(screen.getByTestId("agent-intent-guide-ledger-sync"));
    expect(screen.queryByText("Already activated Ledger Sync?")).toBeNull();

    await user.press(screen.getByTestId("agent-intent-guide-ledger-sync"));
    expect(screen.getByText("Already activated Ledger Sync?")).toBeVisible();
    expect(screen.getByText("First time using Ledger Sync?")).toBeVisible();
  });

  it("should keep the empty state actions in a scroll view for small screens", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const user = userEvent.setup();
    renderAgents();

    const emptyState = await screen.findByTestId("agent-intent-empty");
    await user.press(within(emptyState).getByTestId("agent-intent-guide-security-model"));

    expect(within(emptyState).getByTestId("agent-intent-copy-prompt")).toBeVisible();
    expect(within(emptyState).getByTestId("agent-intent-how-it-works")).toBeVisible();
  });

  it("should open the guide from the security model card", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const user = userEvent.setup();
    const { onHowItWorks } = renderAgents();

    await user.press(await screen.findByTestId("agent-intent-guide-security-model"));
    await user.press(screen.getByTestId("agent-intent-how-it-works"));

    expect(onHowItWorks).toHaveBeenCalledTimes(1);
  });

  it("should show a first agent enrolled elsewhere when the empty state is pulled", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    renderAgents();
    await screen.findByText("Use your agents in Ledger Wallet");
    listProfiles.mockImplementation(() => HttpResponse.json([enrolledLater]));

    const isRefreshing = pullToRefresh("agent-intent-empty");

    expect(isRefreshing()).toBe(true);
    expect(await screen.findByText("Enrolled from the web")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-empty")).toBeNull();
  });

  it("should keep the empty state and stop the spinner when a pull fails", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    renderAgents();
    await screen.findByText("Use your agents in Ledger Wallet");
    listProfiles.mockImplementation(() => agentIntentErrorResponse(500, "Boom"));

    const isRefreshing = pullToRefresh("agent-intent-empty");

    await waitFor(() => expect(isRefreshing()).toBe(false));
    expect(screen.getByText("Use your agents in Ledger Wallet")).toBeVisible();
    expect(listProfiles).toHaveBeenCalledTimes(2);
  });

  it("should offer to retry when the agents cannot be loaded", async () => {
    listProfiles.mockImplementationOnce(() => agentIntentErrorResponse(500, "Boom"));
    const user = userEvent.setup();
    renderAgents();

    expect(await screen.findByText("We could not load your agents.")).toBeVisible();
    await user.press(screen.getByText("Try again"));

    expect(await screen.findByText("Oscar\u2019s agent")).toBeVisible();
    expect(listProfiles).toHaveBeenCalledTimes(2);
  });

  it("should leave the agents with Close when they cannot be loaded", async () => {
    listProfiles.mockImplementation(() => agentIntentErrorResponse(500, "Boom"));
    const onClose = jest.fn();
    const user = userEvent.setup();
    renderAgents({ onClose });

    await user.press(await screen.findByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should show a placeholder while it retries", async () => {
    listProfiles.mockImplementationOnce(() => agentIntentErrorResponse(500, "Boom"));
    const user = userEvent.setup();
    renderAgents();
    await screen.findByText("Try again");
    server.use(http.get(AGENT_PROFILES_URL, () => new Promise<never>(() => undefined)));

    await user.press(screen.getByText("Try again"));

    expect(await screen.findByTestId("agent-intent-loading")).toBeVisible();
  });
});
