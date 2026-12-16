import React from "react";
import { act, screen, userEvent, waitFor, within } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import {
  AGENT_PROFILES_URL,
  agentIntentErrorResponse,
  listenToAgentIntentApi,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import { mockAgentProfileRecord } from "@domain/entity-agent-intent/schema.mock";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { Agents } from "./Agents";
import type { AgentsProps } from "./types";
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

function pullToRefresh(scrollViewTestId: string) {
  const { refreshControl } = screen.getByTestId(scrollViewTestId).props;
  act(() => refreshControl.props.onRefresh());
  return () => screen.getByTestId(scrollViewTestId).props.refreshControl.props.refreshing;
}

function renderAgents(overrides: Partial<AgentsProps> = {}) {
  const props = {
    canListAgents: true,
    agentAppUrl: AGENT_APP_URL,
    onOpenAgent: jest.fn(),
    onCopyPrompt: jest.fn(),
    onHowItWorks: jest.fn(),
    onAddAgentAvailabilityChange: jest.fn(),
    ...overrides,
  };
  renderWithProviders(<Agents {...props} />);
  return props;
}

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

  it("should offer to add an agent once the list is shown", async () => {
    const { onAddAgentAvailabilityChange } = renderAgents();

    await screen.findByText("Oscar\u2019s agent");
    expect(onAddAgentAvailabilityChange).toHaveBeenLastCalledWith(true);
  });

  it("should show the landing page and offer to add an agent without reading the list while the wallet has no identity", async () => {
    const { onAddAgentAvailabilityChange } = renderAgents({ canListAgents: false });

    expect(await screen.findByText("Use your agents in Ledger Wallet")).toBeVisible();
    expect(onAddAgentAvailabilityChange).toHaveBeenLastCalledWith(true);
    expect(pullToRefresh("agent-intent-empty")()).toBe(false);
    expect(listProfiles).not.toHaveBeenCalled();
  });

  it("should offer to add an agent from the empty state", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const { onAddAgentAvailabilityChange } = renderAgents();

    await screen.findByText("Use your agents in Ledger Wallet");
    expect(onAddAgentAvailabilityChange).toHaveBeenLastCalledWith(true);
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
    const sources = screen.getByTestId("agent-intent-empty-sources");
    for (const label of [
      "Claude Code",
      "Codex",
      "Muse",
      "Grok Bot",
      "OpenClaw",
      "Hermes",
      "Cursor",
    ]) {
      expect(within(sources).getByText(label)).toBeVisible();
    }
    expect(screen.getByText("What your agent can do in Ledger Wallet")).toBeVisible();
    expect(screen.getAllByTestId(/^agent-intent-example-/)).toHaveLength(6);
    expect(screen.getByText("Read-only")).toBeVisible();
    expect(screen.getAllByText("Needs approval")).toHaveLength(5);
    expect(screen.getByText("How it works")).toBeVisible();
    expect(screen.getByText("Agent proposes. You decide")).toBeVisible();
  });

  it("should copy the prompt of the empty state", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const user = userEvent.setup();
    const { onCopyPrompt } = renderAgents();

    await user.press(await screen.findByTestId("agent-intent-copy-prompt"));

    expect(onCopyPrompt).toHaveBeenCalledWith(buildAgentSetupPrompt(AGENT_APP_URL));
    expect(onCopyPrompt).toHaveBeenCalledTimes(1);
  });

  it("should shorten the setup prompt and show it again in full", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const user = userEvent.setup();
    renderAgents();
    const prompt = await screen.findByTestId("agent-intent-empty-prompt");
    expect(prompt).not.toHaveProp("numberOfLines", 3);

    await user.press(screen.getByText("Show less"));
    expect(screen.getByTestId("agent-intent-empty-prompt")).toHaveProp("numberOfLines", 3);

    await user.press(screen.getByText("Show more"));
    expect(screen.getByTestId("agent-intent-empty-prompt")).not.toHaveProp("numberOfLines", 3);
  });

  it("should copy an example prompt", async () => {
    listProfiles.mockImplementation(() => HttpResponse.json([]));
    const user = userEvent.setup();
    const { onCopyPrompt } = renderAgents();

    await user.press(await screen.findByLabelText("Copy the Buy a gift card prompt"));

    expect(onCopyPrompt).toHaveBeenCalledWith(
      "Get me a $[amount] Amazon gift card on Bitrefill or CoinGate and propose the payment in [asset] via Ledger Agent Intent.",
    );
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

  it("should show an agent enrolled elsewhere when the list is pulled", async () => {
    renderAgents();
    await screen.findByText("Oscar\u2019s agent");
    listProfiles.mockImplementation(() => HttpResponse.json([profile, enrolledLater]));

    const isRefreshing = pullToRefresh("agent-intent-agents");

    expect(isRefreshing()).toBe(true);
    expect(await screen.findByText("Enrolled from the web")).toBeVisible();
    expect(isRefreshing()).toBe(false);
    expect(listProfiles).toHaveBeenCalledTimes(2);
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

  it("should keep the list and stop the spinner when a pull fails", async () => {
    renderAgents();
    await screen.findByText("Oscar\u2019s agent");
    listProfiles.mockImplementation(() => agentIntentErrorResponse(500, "Boom"));

    const isRefreshing = pullToRefresh("agent-intent-agents");

    await waitFor(() => expect(isRefreshing()).toBe(false));
    expect(screen.getByText("Oscar\u2019s agent")).toBeVisible();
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
