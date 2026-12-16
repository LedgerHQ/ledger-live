import React from "react";
import { act, screen, userEvent, waitFor, within } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import { AGENT_INTENT_REFRESH_INTERVAL_MS } from "@domain/api-agent-intent";
import {
  AGENT_INTENT_STATS_URL,
  AGENT_INTENTS_URL,
  AGENT_PROFILE_URL,
  agentIntentErrorResponse,
  listenToAgentIntentApi,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import {
  mockAgentIntentRecord,
  mockAgentIntentStats,
  mockAgentProfileRecord,
  mockSolanaSendOperation,
  mockSwapOperation,
} from "@domain/entity-agent-intent/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { buildMultiCV } from "@domain/entity-market-countervalues/mock";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { AgentDetail } from "./AgentDetail";

const profile = mockAgentProfileRecord({
  profile: { name: "Oscar\u2019s agent", description: "Trades for Oscar.", source: "openclaw" },
  createdAt: "2026-07-22T09:00:00Z",
});
const sendSol = mockAgentIntentRecord({
  id: "019ac3e2-5b7d-7c41-9a2e-3f6b8d0c1e01",
  intent: mockSolanaSendOperation({ amount: "30000000000" }),
});
const swap = mockAgentIntentRecord({
  id: "019ac3e2-5b7d-7c41-9a2e-3f6b8d0c1e02",
  intent: mockSwapOperation({ fromAmount: "3", toAmount: "4929.93" }),
});

const getProfile = jest.fn<Response, []>();
const getStats = jest.fn<Response, [{ request: Request }]>();
const listIntents = jest.fn<Response, [{ request: Request }]>();

const server = listenToAgentIntentApi();

const USD = getFiatCurrencyByTicker("USD");
const SOLANA = getCryptoCurrencyById("solana");
const ETHEREUM = getCryptoCurrencyById("ethereum");

function renderDetail(state?: Record<string, unknown>) {
  const props = {
    agentPubkey: profile.agentPubkey,
    onTitleChange: jest.fn(),
    onOpenIntent: jest.fn(),
    onViewHistory: jest.fn(),
    onCopyPrompt: jest.fn(),
    trackUsdRates: jest.fn(),
  };
  renderWithProviders(<AgentDetail {...props} />, { state });
  return props;
}

describe("AgentDetail (Native)", () => {
  beforeEach(() => {
    getProfile.mockReset().mockImplementation(() => HttpResponse.json(profile));
    getStats
      .mockReset()
      .mockImplementation(() =>
        HttpResponse.json(mockAgentIntentStats({ total: 30, approved: 1 })),
      );
    listIntents.mockReset().mockImplementation(() => HttpResponse.json([sendSol, swap]));
    server.use(
      http.get(AGENT_PROFILE_URL, getProfile),
      http.get(AGENT_INTENT_STATS_URL, getStats),
      http.get(AGENT_INTENTS_URL, listIntents),
    );
  });

  it("should show a placeholder while the agent loads", () => {
    renderDetail();

    expect(screen.getByTestId("agent-intent-loading")).toBeVisible();
  });

  it("should describe the agent", async () => {
    renderDetail();

    expect(await screen.findByText("Active since 22/07/2026")).toBeVisible();
    expect(screen.getByTestId("agent-intent-source-logo-openclaw")).toBeVisible();
    expect(screen.getByText("OpenClaw")).toBeVisible();
    expect(screen.getByText("Trades for Oscar.")).toBeVisible();
    expect(screen.getByText("ID: ADKZ auWC jphA fx")).toBeVisible();
  });

  it("should give the name of the agent to the title", async () => {
    const { onTitleChange } = renderDetail();

    await waitFor(() => expect(onTitleChange).toHaveBeenCalledWith("Oscar\u2019s agent"));
    expect(onTitleChange).toHaveBeenCalledTimes(1);
  });

  it("should show the share of decided proposals the user approved", async () => {
    renderDetail();

    const approvalRate = await screen.findByTestId("agent-intent-approval-rate");
    expect(within(approvalRate).getByText("Approval rate")).toBeVisible();
    expect(within(approvalRate).getByText("5%")).toBeVisible();
  });

  it("should read out the approved and rejected counts of the approval bar", async () => {
    renderDetail();

    expect(await screen.findByLabelText("1 accepted, 20 rejected")).toBeVisible();
  });

  it("should leave pending proposals out of the acceptance rate", async () => {
    getStats.mockImplementation(() =>
      HttpResponse.json(mockAgentIntentStats({ total: 10, approved: 6, rejected: 2 })),
    );
    renderDetail();

    expect(await screen.findByText("75%")).toBeVisible();
  });

  it("should show a dash as the approval rate when no proposal was decided", async () => {
    getStats.mockImplementation(() =>
      HttpResponse.json(mockAgentIntentStats({ total: 4, approved: 0, rejected: 0 })),
    );
    renderDetail();

    const approvalRate = await screen.findByTestId("agent-intent-approval-rate");
    expect(within(approvalRate).getByText("\u2014")).toBeVisible();
  });

  it("should show a dash as the approval rate before the agent proposed anything", async () => {
    getStats.mockImplementation(() =>
      HttpResponse.json(mockAgentIntentStats({ total: 0, approved: 0, rejected: 0 })),
    );
    renderDetail();

    const approvalRate = await screen.findByTestId("agent-intent-approval-rate");
    expect(within(approvalRate).getByText("—")).toBeVisible();
  });

  it("should draw the halftone of the agent at the top of its scrolled profile", async () => {
    getProfile.mockImplementation(() =>
      HttpResponse.json({
        ...profile,
        profile: { ...profile.profile, iconRef: "agent-mark:v1:2:1" },
      }),
    );
    renderDetail();

    await screen.findByText("Send SOL");
    expect(
      within(screen.getByTestId("agent-intent-agent-detail")).getByTestId("agent-intent-halftone"),
    ).toBeOnTheScreen();
  });

  it("should ask only for the pending proposals of this agent", async () => {
    renderDetail();

    await screen.findByText("Send SOL");
    const { searchParams } = new URL(listIntents.mock.calls[0][0].request.url);
    expect(searchParams.get("agentPubkey")).toBe(profile.agentPubkey);
    expect(searchParams.get("status")).toBe("created,crafted");
    expect(searchParams.get("pageSize")).toBe("50");
  });

  it("should load the next page of proposals on demand", async () => {
    listIntents.mockImplementation(({ request }) =>
      new URL(request.url).searchParams.get("cursor") === "page-2"
        ? HttpResponse.json([swap])
        : HttpResponse.json([sendSol], { headers: { "X-Ledger-Next": "page-2" } }),
    );
    const user = userEvent.setup();
    renderDetail();

    await user.press(await screen.findByText("Show more"));

    expect(await screen.findByText("Swap ETH / USDC")).toBeVisible();
    expect(screen.getByText("Send SOL")).toBeVisible();
    expect(screen.queryByText("Show more")).toBeNull();
  });

  it("should offer to retry when the next page of proposals fails", async () => {
    listIntents.mockImplementation(({ request }) =>
      new URL(request.url).searchParams.get("cursor") === "page-2"
        ? agentIntentErrorResponse(500, "Boom")
        : HttpResponse.json([sendSol], { headers: { "X-Ledger-Next": "page-2" } }),
    );
    const user = userEvent.setup();
    renderDetail();

    await user.press(await screen.findByText("Show more"));

    expect(await screen.findByText("Could not load more proposals.")).toBeVisible();
    expect(screen.getByText("Send SOL")).toBeVisible();
  });

  it("should warn about pending proposals it cannot display", async () => {
    listIntents.mockImplementation(() =>
      HttpResponse.json([{ ...swap, intent: { type: "mint" } }, { id: "broken" }]),
    );
    renderDetail();

    expect(await screen.findByText("2 proposals could not be displayed.")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-no-proposals")).toBeNull();
    expect(screen.queryByTestId("agent-intent-prompt-examples")).toBeNull();
  });

  it("should refresh the counts with the pending proposals", async () => {
    jest.useFakeTimers();
    try {
      renderDetail();
      await screen.findByText("Send SOL");
      const statsCalls = getStats.mock.calls.length;
      const listCalls = listIntents.mock.calls.length;

      await act(() => jest.advanceTimersByTimeAsync(AGENT_INTENT_REFRESH_INTERVAL_MS));

      await waitFor(() => expect(getStats.mock.calls.length).toBeGreaterThan(statsCalls));
      expect(listIntents.mock.calls.length).toBeGreaterThan(listCalls);
    } finally {
      jest.useRealTimers();
    }
  });

  it("should list the pending proposals with their amount", async () => {
    renderDetail();

    expect(await screen.findByText("Send SOL")).toBeVisible();
    expect(screen.getByText("30 SOL")).toBeVisible();
    expect(screen.getByText("Swap ETH / USDC")).toBeVisible();
    expect(screen.getByText("3 ETH")).toBeVisible();
  });

  it("should show under each amount what it is worth in USD", async () => {
    renderDetail({
      countervalues: {
        rates: buildMultiCV([
          { pair: { from: SOLANA, to: USD }, latest: 150 },
          { pair: { from: ETHEREUM, to: USD }, latest: 3000 },
        ]),
      },
    });

    expect(await screen.findByText("$4,500.00")).toBeVisible();
    expect(screen.getByText("$9,000.00")).toBeVisible();
  });

  it("should show no USD value while the rates are unknown", async () => {
    renderDetail();

    expect(await screen.findByText("30 SOL")).toBeVisible();
    expect(screen.queryByText(/\$/)).toBeNull();
  });

  it("should ask the app to track the USD rates of the proposals", async () => {
    const { trackUsdRates } = renderDetail();

    await waitFor(() => expect(trackUsdRates).toHaveBeenCalledWith([SOLANA, ETHEREUM]));
  });

  it("should open a proposal when its row is pressed", async () => {
    const { onOpenIntent } = renderDetail();
    const user = userEvent.setup();

    await user.press(await screen.findByTestId(`agent-intent-row-${swap.id}`));

    expect(onOpenIntent).toHaveBeenCalledWith(swap.id);
    expect(onOpenIntent).toHaveBeenCalledTimes(1);
  });

  it("should open the history of the agent", async () => {
    const { onViewHistory } = renderDetail();
    const user = userEvent.setup();

    await user.press(await screen.findByText("View history"));

    expect(onViewHistory).toHaveBeenCalledTimes(1);
  });

  it("should not offer the history when the app cannot open it", async () => {
    renderWithProviders(
      <AgentDetail
        agentPubkey={profile.agentPubkey}
        onTitleChange={jest.fn()}
        onOpenIntent={jest.fn()}
        onCopyPrompt={jest.fn()}
        trackUsdRates={jest.fn()}
      />,
    );

    await screen.findByText("Send SOL");
    expect(screen.queryByText("View history")).toBeNull();
  });

  it("should not offer to remove the agent when the app cannot remove it", async () => {
    renderWithProviders(
      <AgentDetail
        agentPubkey={profile.agentPubkey}
        onTitleChange={jest.fn()}
        onOpenIntent={jest.fn()}
        onCopyPrompt={jest.fn()}
        trackUsdRates={jest.fn()}
      />,
    );

    await screen.findByText("Send SOL");
    expect(screen.queryByText("Remove agent")).toBeNull();
  });

  it("should not offer the history while every intent of the agent is pending", async () => {
    getStats.mockImplementation(() =>
      HttpResponse.json(mockAgentIntentStats({ total: 2, approved: 0, rejected: 0 })),
    );
    renderDetail();

    expect(await screen.findByText("Send SOL")).toBeVisible();
    expect(screen.queryByText("View history")).toBeNull();
    expect(screen.queryByTestId("agent-intent-prompt-examples")).toBeNull();
  });

  it("should suggest example prompts to an agent that proposed nothing yet", async () => {
    listIntents.mockImplementation(() => HttpResponse.json([]));
    getStats.mockImplementation(() =>
      HttpResponse.json(mockAgentIntentStats({ total: 0, approved: 0, rejected: 0 })),
    );
    renderDetail();

    expect(
      await screen.findByText("No intents yet. Start by trying one of the example prompts."),
    ).toBeVisible();
    expect(screen.getAllByTestId(/^agent-intent-example-/)).toHaveLength(6);
    expect(screen.queryByText("View history")).toBeNull();
  });

  it("should suggest example prompts and offer the history when nothing is pending", async () => {
    listIntents.mockImplementation(() => HttpResponse.json([]));
    const { onViewHistory } = renderDetail();
    const user = userEvent.setup();

    expect(await screen.findByText("Nothing pending now")).toBeVisible();
    expect(screen.getAllByTestId(/^agent-intent-example-/)).toHaveLength(6);
    await user.press(screen.getByText("View history"));

    expect(onViewHistory).toHaveBeenCalledTimes(1);
  });

  it("should offer the history of intents that ended without a decision", async () => {
    listIntents.mockImplementation(() => HttpResponse.json([]));
    getStats.mockImplementation(() =>
      HttpResponse.json(mockAgentIntentStats({ total: 1, approved: 0, rejected: 0 })),
    );
    renderDetail();

    expect(await screen.findByText("Nothing pending now")).toBeVisible();
    expect(screen.getByText("View history")).toBeVisible();
  });

  it("should copy an example prompt", async () => {
    listIntents.mockImplementation(() => HttpResponse.json([]));
    const { onCopyPrompt } = renderDetail();
    const user = userEvent.setup();

    await user.press(await screen.findByLabelText("Copy the Buy a gift card prompt"));

    expect(onCopyPrompt).toHaveBeenCalledWith(
      "Get me a $[amount] Amazon gift card on Bitrefill or CoinGate and propose the payment in [asset] via Ledger Agent Intent.",
    );
    expect(onCopyPrompt).toHaveBeenCalledTimes(1);
  });

  it("should still show an agent that has no profile", async () => {
    getProfile.mockImplementation(() => agentIntentErrorResponse(404, "Agent profile not found."));
    const { onTitleChange } = renderDetail();

    expect(await screen.findByText("Pending intents")).toBeVisible();
    expect(onTitleChange).toHaveBeenCalledWith("02a1b2\u20268f90");
    expect(onTitleChange).toHaveBeenCalledTimes(1);
  });

  it("should offer to retry when the pending proposals cannot be loaded", async () => {
    listIntents.mockImplementationOnce(() => agentIntentErrorResponse(500, "Boom"));
    const user = userEvent.setup();
    renderDetail();

    await user.press(await screen.findByText("Try again"));

    expect(await screen.findByText("Send SOL")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-no-proposals")).toBeNull();
  });

  it("should offer to retry when the agent cannot be loaded", async () => {
    getStats.mockImplementationOnce(() => agentIntentErrorResponse(500, "Boom"));
    const user = userEvent.setup();
    renderDetail();

    expect(await screen.findByText("We could not load this agent.")).toBeVisible();
    await user.press(screen.getByText("Try again"));

    expect(await screen.findByText("Send SOL")).toBeVisible();
  });

  it("should show a placeholder while it retries", async () => {
    getStats.mockImplementationOnce(() => agentIntentErrorResponse(500, "Boom"));
    const user = userEvent.setup();
    renderDetail();
    await screen.findByText("Try again");
    server.use(http.get(AGENT_INTENT_STATS_URL, () => new Promise<never>(() => undefined)));

    await user.press(screen.getByText("Try again"));

    expect(await screen.findByTestId("agent-intent-loading")).toBeVisible();
  });
});
