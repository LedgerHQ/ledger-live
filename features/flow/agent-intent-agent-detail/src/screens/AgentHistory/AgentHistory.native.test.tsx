import React from "react";
import { screen, userEvent, within } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import {
  AGENT_INTENTS_URL,
  AGENT_PROFILE_URL,
  agentIntentErrorResponse,
  listenToAgentIntentApi,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import {
  mockAgentIntentRecord,
  mockAgentProfileRecord,
  mockSolanaSendOperation,
  mockSwapOperation,
} from "@domain/entity-agent-intent/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { buildMultiCV } from "@domain/entity-market-countervalues/mock";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { FlatList } from "react-native";
import { AgentHistory } from "./AgentHistory";

type StubListProps<T> = Readonly<{
  data: readonly T[];
  renderItem: (info: { item: T; index: number }) => React.ReactElement;
  keyExtractor: (item: T) => string;
  ListHeaderComponent?: React.ReactElement | null;
  ListEmptyComponent?: React.ReactElement | null;
  ListFooterComponent?: React.ReactElement | null;
  testID?: string;
}>;

jest.mock("react-native", () => {
  const { createElement, Fragment } = jest.requireActual<typeof import("react")>("react");
  const reactNative = jest.requireActual<typeof import("react-native")>("react-native");
  function StubFlatList<T>({
    data,
    renderItem,
    keyExtractor,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
    testID,
  }: StubListProps<T>) {
    const rows = data.map((item, index) =>
      createElement(Fragment, { key: keyExtractor(item) }, renderItem({ item, index })),
    );
    return createElement(
      reactNative.View,
      { testID },
      ListHeaderComponent,
      data.length === 0 ? ListEmptyComponent : rows,
      ListFooterComponent,
    );
  }
  return { ...reactNative, FlatList: StubFlatList };
});

const profile = mockAgentProfileRecord({
  profile: { name: "Oscar’s agent", description: "Trades for Oscar.", source: "openclaw" },
});
const acceptedSend = mockAgentIntentRecord({
  id: "019ac3e2-5b7d-7c41-9a2e-3f6b8d0c1e11",
  status: "success",
  intent: mockSolanaSendOperation({ amount: "30000000000" }),
});
const rejectedSwap = mockAgentIntentRecord({
  id: "019ac3e2-5b7d-7c41-9a2e-3f6b8d0c1e12",
  status: "rejected",
  intent: mockSwapOperation({ fromAmount: "3", toAmount: "4929.93" }),
});

const getProfile = jest.fn<Response, []>();
const listIntents = jest.fn<Response, [{ request: Request }]>();

const server = listenToAgentIntentApi();

const USD = getFiatCurrencyByTicker("USD");
const SOLANA = getCryptoCurrencyById("solana");

function renderHistory(state?: Record<string, unknown>) {
  const props = {
    agentPubkey: profile.agentPubkey,
    onOpenIntent: jest.fn(),
    trackUsdRates: jest.fn(),
  };
  renderWithProviders(<AgentHistory {...props} />, { state });
  return props;
}

describe("AgentHistory (Native)", () => {
  beforeEach(() => {
    getProfile.mockReset().mockImplementation(() => HttpResponse.json(profile));
    listIntents
      .mockReset()
      .mockImplementation(() => HttpResponse.json([acceptedSend, rejectedSwap]));
    server.use(http.get(AGENT_PROFILE_URL, getProfile), http.get(AGENT_INTENTS_URL, listIntents));
  });

  it("should show a placeholder while the history loads", () => {
    renderHistory();

    expect(screen.getByTestId("agent-intent-loading")).toBeVisible();
  });

  it("should ask only for the resolved requests of this agent", async () => {
    renderHistory();

    await screen.findByText("Send SOL");
    const { searchParams } = new URL(listIntents.mock.calls[0][0].request.url);
    expect(searchParams.get("agentPubkey")).toBe(profile.agentPubkey);
    expect(searchParams.get("status")).toBe(
      "signed,broadcast,success,failed,rejected,cancelled,expired",
    );
    expect(searchParams.get("pageSize")).toBe("50");
  });

  it("should list the resolved requests with their amount and state", async () => {
    renderHistory();

    const send = await screen.findByTestId(`agent-intent-row-${acceptedSend.id}`);
    expect(within(send).getByText("Send SOL")).toBeVisible();
    expect(within(send).getByText("30 SOL")).toBeVisible();
    expect(within(send).getByText("Accepted")).toBeVisible();
    const swap = screen.getByTestId(`agent-intent-row-${rejectedSwap.id}`);
    expect(within(swap).getByText("Swap ETH / USDC")).toBeVisible();
    expect(within(swap).getByText("Rejected")).toBeVisible();
  });

  it("should name the agent on every request", async () => {
    renderHistory();

    await screen.findByText("Send SOL");
    expect(screen.getAllByText("Oscar’s agent")).toHaveLength(2);
  });

  it("should show a state this build does not know by its name", async () => {
    listIntents.mockImplementation(() =>
      HttpResponse.json([{ ...acceptedSend, status: "refunded" }]),
    );
    renderHistory();

    expect(await screen.findByText("refunded")).toBeVisible();
  });

  it("should show under each amount what it is worth in USD", async () => {
    renderHistory({
      countervalues: { rates: buildMultiCV([{ pair: { from: SOLANA, to: USD }, latest: 150 }]) },
    });

    expect(await screen.findByText("$4,500.00")).toBeVisible();
  });

  it("should open a request when its row is pressed", async () => {
    const { onOpenIntent } = renderHistory();
    const user = userEvent.setup();

    await user.press(await screen.findByTestId(`agent-intent-row-${rejectedSwap.id}`));

    expect(onOpenIntent).toHaveBeenCalledWith(rejectedSwap.id);
    expect(onOpenIntent).toHaveBeenCalledTimes(1);
  });

  it("should load the next page of requests on demand", async () => {
    listIntents.mockImplementation(({ request }) =>
      new URL(request.url).searchParams.get("cursor") === "page-2"
        ? HttpResponse.json([rejectedSwap])
        : HttpResponse.json([acceptedSend], { headers: { "X-Ledger-Next": "page-2" } }),
    );
    const user = userEvent.setup();
    renderHistory();

    await user.press(await screen.findByText("Show more"));

    expect(await screen.findByText("Swap ETH / USDC")).toBeVisible();
    expect(screen.getByText("Send SOL")).toBeVisible();
    expect(screen.queryByText("Show more")).toBeNull();
  });

  it("should warn about requests it cannot display", async () => {
    listIntents.mockImplementation(() =>
      HttpResponse.json([{ ...rejectedSwap, intent: { type: "mint" } }, { id: "broken" }]),
    );
    renderHistory();

    expect(await screen.findByText("2 requests could not be displayed.")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-history-empty")).toBeNull();
  });

  it("should refresh the history when it opens again", async () => {
    listIntents.mockImplementation(() => HttpResponse.json([acceptedSend]));
    const props = {
      agentPubkey: profile.agentPubkey,
      onOpenIntent: jest.fn(),
      trackUsdRates: jest.fn(),
    };
    const { rerender } = renderWithProviders(<AgentHistory {...props} />);
    await screen.findByText("Send SOL");
    listIntents.mockImplementation(() => HttpResponse.json([acceptedSend, rejectedSwap]));

    rerender(<React.Fragment />);
    rerender(<AgentHistory {...props} />);

    expect(await screen.findByText("Swap ETH / USDC")).toBeVisible();
  });

  it("should render the history in a virtualized list", async () => {
    renderHistory();

    await screen.findByTestId(`agent-intent-row-${acceptedSend.id}`);
    expect(screen.UNSAFE_getByType(FlatList).props.data).toHaveLength(2);
  });

  it("should say so when no request is resolved yet", async () => {
    listIntents.mockImplementation(() => HttpResponse.json([]));
    renderHistory();

    expect(await screen.findByText("No resolved requests yet")).toBeVisible();
  });

  it("should still show the history of an agent that has no profile", async () => {
    getProfile.mockImplementation(() => agentIntentErrorResponse(404, "Agent profile not found."));
    renderHistory();

    expect(await screen.findByText("Accepted")).toBeVisible();
    expect(screen.getAllByText("02a1b2…8f90")).toHaveLength(2);
  });

  it("should offer to retry when the history cannot be loaded", async () => {
    listIntents.mockImplementationOnce(() => agentIntentErrorResponse(500, "Boom"));
    const user = userEvent.setup();
    renderHistory();

    expect(await screen.findByText("We could not load the history of this agent.")).toBeVisible();
    await user.press(screen.getByText("Try again"));

    expect(await screen.findByText("Send SOL")).toBeVisible();
  });
});
