import React from "react";
import { screen, userEvent, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import {
  AGENT_INTENT_URL,
  agentIntentErrorResponse,
  listenToAgentIntentApi,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import {
  AccountIdSchema,
  LegacyAccountEntrySchema,
  accountsSlice,
  initialAccountsState,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import {
  mockAgentIntentRecord,
  mockEvmSendOperation,
  mockSolanaSendOperation,
  mockSwapOperation,
} from "@domain/entity-agent-intent/schema.mock";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { IntentRequest } from "./IntentRequest";

const swap = mockAgentIntentRecord({
  intent: mockSwapOperation({
    fromAmount: "1",
    toAmount: "1643.31",
    provider: "oneinch",
    description: "Rebalance the portfolio.",
  }),
});
const getIntent = jest.fn<Response, []>();

const server = listenToAgentIntentApi();

const emptyWallet = {
  accountEntries: initialAccountsState,
  wallet: { accountNames: new Map() },
};
const recipientAddress = "0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF";
const senderAccount = LegacyAccountEntrySchema.parse(mockAccountEntry());
const recipientAccount = LegacyAccountEntrySchema.parse(
  mockAccountEntry({
    descriptor: mockAddressAccountDescriptor({ key: recipientAddress, path: "m/44h/60h/1h/0/0" }),
    legacyId: AccountIdSchema.parse(`js:2:ethereum:${recipientAddress}:`),
  }),
);

function walletWith(...accounts: { entry: typeof senderAccount; name: string }[]) {
  return {
    accountEntries: accountsSlice.reducer(
      initialAccountsState,
      legacyAccountsSynced(accounts.map(({ entry }) => entry)),
    ),
    wallet: { accountNames: new Map(accounts.map(({ entry, name }) => [entry.legacyId, name])) },
  };
}

const walletWithSender = walletWith({ entry: senderAccount, name: "Trading" });

function renderRequest(state: Record<string, unknown> = emptyWallet) {
  const props = {
    intentId: swap.id,
    onTitleChange: jest.fn(),
    onReview: jest.fn(),
    onReject: jest.fn(),
  };
  renderWithProviders(<IntentRequest {...props} />, { state });
  return props;
}

describe("IntentRequest (Native)", () => {
  beforeEach(() => {
    getIntent.mockReset().mockImplementation(() => HttpResponse.json(swap));
    server.use(http.get(AGENT_INTENT_URL, getIntent));
  });

  it("should show a placeholder while the request loads", () => {
    renderRequest();

    expect(screen.getByTestId("agent-intent-loading")).toBeVisible();
  });

  it("should show what a swap sends and receives", async () => {
    renderRequest();

    expect(await screen.findByText("1 ETH")).toBeVisible();
    expect(screen.getByText("1,643.31 USDC")).toBeVisible();
    expect(screen.getByText("with 1inch")).toBeVisible();
    expect(screen.getByTestId("agent-intent-provider-icon")).toBeVisible();
    expect(screen.getAllByText("0x71C7656EC7ab88b098defB751B7401B5f6d8976F")).toHaveLength(2);
  });

  it("should show what the agent wrote", async () => {
    renderRequest();

    expect(await screen.findByText("Rebalance the portfolio.")).toBeVisible();
    expect(screen.getByText("Written by the agent")).toBeVisible();
  });

  it("should title the screen after the kind of request", async () => {
    const { onTitleChange } = renderRequest();

    await waitFor(() => expect(onTitleChange).toHaveBeenCalledWith("Swap request"));
    expect(onTitleChange).toHaveBeenCalledTimes(1);
  });

  it("should show a send with its recipient", async () => {
    getIntent.mockImplementation(() =>
      HttpResponse.json(
        mockAgentIntentRecord({
          intent: mockEvmSendOperation({ amount: "1000000000000000000" }),
        }),
      ),
    );
    const { onTitleChange } = renderRequest();

    expect(await screen.findByText("1 ETH")).toBeVisible();
    expect(screen.getByText("To 0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-request-receive")).toBeNull();
    await waitFor(() => expect(onTitleChange).toHaveBeenCalledWith("Send request"));
    expect(onTitleChange).toHaveBeenCalledTimes(1);
  });

  it("should show EVM addresses with 0x, as the device does", async () => {
    getIntent.mockImplementation(() =>
      HttpResponse.json(
        mockAgentIntentRecord({
          intent: mockEvmSendOperation({
            sender: "71c7656ec7ab88b098defb751b7401b5f6d8976f",
            recipient: "2b5ad5c4795c026514f8317c7a215e218dccd6cf",
          }),
        }),
      ),
    );
    renderRequest();

    expect(await screen.findByText("0x71c7656ec7ab88b098defb751b7401b5f6d8976f")).toBeVisible();
    expect(screen.getByText("To 0x2b5ad5c4795c026514f8317c7a215e218dccd6cf")).toBeVisible();
  });

  it("should name the sending account when it is in the wallet", async () => {
    getIntent.mockImplementation(() =>
      HttpResponse.json(mockAgentIntentRecord({ intent: mockEvmSendOperation() })),
    );
    renderRequest(walletWithSender);

    expect(await screen.findByText("Trading")).toBeVisible();
    expect(screen.queryByText("0x71C7656EC7ab88b098defB751B7401B5f6d8976F")).toBeNull();
  });

  it("should name the account on both sides of a swap", async () => {
    renderRequest(walletWithSender);

    expect(await screen.findAllByText("Trading")).toHaveLength(2);
  });

  it("should show the sender address when no account of the wallet matches it", async () => {
    getIntent.mockImplementation(() =>
      HttpResponse.json(
        mockAgentIntentRecord({
          intent: mockEvmSendOperation({ sender: recipientAddress }),
        }),
      ),
    );
    renderRequest(walletWithSender);

    expect(await screen.findByText(recipientAddress)).toBeVisible();
  });

  it("should name the recipient account when it is in the wallet, with its address below", async () => {
    getIntent.mockImplementation(() =>
      HttpResponse.json(mockAgentIntentRecord({ intent: mockEvmSendOperation() })),
    );
    renderRequest(
      walletWith(
        { entry: senderAccount, name: "Trading" },
        { entry: recipientAccount, name: "Savings" },
      ),
    );

    expect(await screen.findByText("To Savings")).toBeVisible();
    expect(screen.getByText(recipientAddress)).toBeVisible();
  });

  it("should show the memo of a send", async () => {
    getIntent.mockImplementation(() =>
      HttpResponse.json(
        mockAgentIntentRecord({ intent: mockSolanaSendOperation({ memo: "Invoice 42" }) }),
      ),
    );
    renderRequest();

    expect(await screen.findByText("Memo: Invoice 42")).toBeVisible();
    expect(screen.getByText("To 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM")).toBeVisible();
  });

  it("should say so when the request is of a kind the app does not know", async () => {
    getIntent.mockImplementation(() =>
      HttpResponse.json({ ...swap, intent: { type: "mint", network: "ethereum" } }),
    );
    renderRequest();

    expect(await screen.findByTestId("agent-intent-unsupported")).toBeVisible();
  });

  it("should call back on review", async () => {
    const user = userEvent.setup();
    const { onReview, onReject } = renderRequest();

    await user.press(await screen.findByTestId("agent-intent-request-review"));

    expect(onReview).toHaveBeenCalledTimes(1);
    expect(onReject).not.toHaveBeenCalled();
  });

  it("should call back on reject", async () => {
    const user = userEvent.setup();
    const { onReview, onReject } = renderRequest();

    await user.press(await screen.findByTestId("agent-intent-request-reject"));

    expect(onReject).toHaveBeenCalledTimes(1);
    expect(onReview).not.toHaveBeenCalled();
  });

  it("should offer to retry when the request cannot be loaded", async () => {
    getIntent.mockImplementationOnce(() => agentIntentErrorResponse(500, "Boom"));
    const user = userEvent.setup();
    renderRequest();

    expect(await screen.findByText("We could not load this request.")).toBeVisible();
    await user.press(screen.getByText("Try again"));

    expect(await screen.findByText("1,643.31 USDC")).toBeVisible();
  });

  it("should show a placeholder while it retries", async () => {
    getIntent.mockImplementationOnce(() => agentIntentErrorResponse(500, "Boom"));
    const user = userEvent.setup();
    renderRequest();
    await screen.findByText("Try again");
    server.use(http.get(AGENT_INTENT_URL, () => new Promise<never>(() => undefined)));

    await user.press(screen.getByText("Try again"));

    expect(await screen.findByTestId("agent-intent-loading")).toBeVisible();
  });
});
