import React from "react";
import { act, screen, userEvent, waitFor, within } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import { AGENT_INTENT_REFRESH_INTERVAL_MS } from "@domain/api-agent-intent";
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
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { TokenCurrencySchema } from "@domain/entity-currency-token";
import { buildMultiCV, type BuildCVInput } from "@domain/entity-market-countervalues/mock";
import {
  mockAgentIntentRecord,
  mockEvmSendOperation,
  mockSolanaSendOperation,
  mockSwapOperation,
} from "@domain/entity-agent-intent/schema.mock";
import { useAccountData } from "@features/platform-account-data";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { useCurrenciesByIds } from "@features/platform-currencies";
import { IntentRequest } from "./IntentRequest";
import type { IntentRequestProps } from "./IntentRequest.types";

jest.mock("@features/platform-currencies", () => ({
  ...jest.requireActual("@features/platform-currencies"),
  useCurrenciesByIds: jest.fn(),
}));
jest.mock("@features/platform-account-data", () => ({ useAccountData: jest.fn(() => ({})) }));

const USD = getFiatCurrencyByTicker("USD");
const ETHEREUM = getCryptoCurrencyById("ethereum");
const USDC = TokenCurrencySchema.parse({
  type: "TokenCurrency",
  id: "ethereum/erc20/usd__coin",
  parentCurrencyId: "ethereum",
  contractAddress: "0xA0b86991c6218b36c1D19D4a2e9Eb0cE3606eB48",
  tokenType: "erc20",
  name: "USD Coin",
  ticker: "USDC",
  units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
});
const KNOWN_CURRENCIES = new Map<string, CryptoOrTokenCurrency>([
  [ETHEREUM.id, ETHEREUM],
  [USDC.id, USDC],
]);
const resolvedCurrencies = new Map<string, ReadonlyMap<string, CryptoOrTokenCurrency>>();

function resolveCurrencies(ids: readonly string[]) {
  const key = JSON.stringify(ids);
  const resolved =
    resolvedCurrencies.get(key) ??
    new Map(ids.flatMap(id => (KNOWN_CURRENCIES.has(id) ? [[id, KNOWN_CURRENCIES.get(id)!]] : [])));
  resolvedCurrencies.set(key, resolved);
  return resolved;
}

function usdRates(...rates: [CryptoOrTokenCurrency, number][]) {
  const inputs: BuildCVInput[] = rates.map(([from, latest]) => ({
    pair: { from, to: USD },
    latest,
  }));
  return { rates: buildMultiCV(inputs) };
}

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
  accountBalances: {},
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
    accountBalances: {},
  };
}

const walletWithSender = walletWith({ entry: senderAccount, name: "Trading" });

function senderBalances(balances: Record<string, string>) {
  return {
    [senderAccount.accountUUID]: Object.entries(balances).map(([assetId, balance]) => ({
      assetId,
      balance,
      spendableBalance: balance,
    })),
  };
}

const ethSend = mockAgentIntentRecord({ intent: mockEvmSendOperation() });

function renderRequest(
  state: Record<string, unknown> = emptyWallet,
  overrides: Partial<IntentRequestProps> = {},
) {
  const props = {
    intentId: swap.id,
    onTitleChange: jest.fn(),
    onReview: jest.fn(),
    onReject: jest.fn(),
    onOpenUrl: jest.fn(),
    trackUsdRates: jest.fn(),
    ...overrides,
  };
  renderWithProviders(<IntentRequest {...props} />, { state });
  return props;
}

describe("IntentRequest (Native)", () => {
  beforeEach(() => {
    jest.mocked(useCurrenciesByIds).mockImplementation(resolveCurrencies);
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

  it("should show what a send is worth in USD", async () => {
    getIntent.mockImplementation(() =>
      HttpResponse.json(
        mockAgentIntentRecord({ intent: mockEvmSendOperation({ amount: "100000000000000" }) }),
      ),
    );
    renderRequest({ ...emptyWallet, countervalues: usdRates([ETHEREUM, 3000]) });

    expect(await screen.findByText("0.0001 ETH")).toBeVisible();
    expect(screen.getByText("$0.30")).toBeVisible();
  });

  it("should show what both sides of a swap are worth in USD", async () => {
    renderRequest({ ...emptyWallet, countervalues: usdRates([ETHEREUM, 3000], [USDC, 1]) });

    expect(await screen.findByText("$3,000.00")).toBeVisible();
    expect(screen.getByText("$1,643.31")).toBeVisible();
  });

  it("should show a tiny USD value as less than a cent", async () => {
    getIntent.mockImplementation(() =>
      HttpResponse.json(
        mockAgentIntentRecord({ intent: mockEvmSendOperation({ amount: "1000000000" }) }),
      ),
    );
    renderRequest({ ...emptyWallet, countervalues: usdRates([ETHEREUM, 3000]) });

    expect(await screen.findByText("< $0.01")).toBeVisible();
  });

  it("should show no USD value while the rate is unknown", async () => {
    renderRequest();

    expect(await screen.findByText("1 ETH")).toBeVisible();
    expect(screen.queryByText(/\$/)).toBeNull();
  });

  it("should ask the app to track the USD rates of the assets", async () => {
    const { trackUsdRates } = renderRequest();

    await waitFor(() => expect(trackUsdRates).toHaveBeenCalledWith([ETHEREUM, USDC]));
  });

  it("should show the balance of the sending account beside its name", async () => {
    renderRequest({
      ...walletWithSender,
      accountBalances: senderBalances({ ethereum: "2500000000000000000", [USDC.id]: "12340000" }),
      countervalues: usdRates([ETHEREUM, 3000], [USDC, 1]),
    });

    expect(await screen.findByText("2.5 ETH ($7,500.00)")).toBeVisible();
    expect(screen.getByText("12.34 USDC ($12.34)")).toBeVisible();
  });

  it("should show a balance with eight decimals at most", async () => {
    renderRequest({
      ...walletWithSender,
      accountBalances: senderBalances({ ethereum: "1234567899999999999" }),
    });

    expect(await screen.findByText("1.23456789 ETH")).toBeVisible();
  });

  it("should keep the balance of the sending account read while the request is pending", async () => {
    renderRequest(walletWithSender);

    expect(await screen.findAllByText("Trading")).toHaveLength(2);
    expect(useAccountData).toHaveBeenLastCalledWith("balance", senderAccount.accountUUID);
  });

  it("should show no balance once the request is resolved", async () => {
    getIntent.mockImplementation(() => HttpResponse.json({ ...swap, status: "success" }));
    renderRequest({
      ...walletWithSender,
      accountBalances: senderBalances({ ethereum: "2500000000000000000" }),
    });

    expect(await screen.findByText("Accepted")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-request-send-balance")).toBeNull();
    expect(useAccountData).toHaveBeenLastCalledWith("balance", undefined);
  });

  it("should show the estimated fee of a send in USD", async () => {
    getIntent.mockImplementation(() => HttpResponse.json(ethSend));
    renderRequest(
      { ...emptyWallet, countervalues: usdRates([ETHEREUM, 3000]) },
      { estimatedFeeInBaseUnits: "21000000000000" },
    );

    expect(await screen.findByText("Estimated fees: $0.06")).toBeVisible();
  });

  it("should show the estimated fee in the network's coin while its USD rate is unknown", async () => {
    getIntent.mockImplementation(() => HttpResponse.json(ethSend));
    renderRequest(emptyWallet, { estimatedFeeInBaseUnits: "21000000000000" });

    expect(await screen.findByText("Estimated fees: 0.000021 ETH")).toBeVisible();
  });

  it("should keep every decimal of a fee smaller than the balance precision", async () => {
    getIntent.mockImplementation(() => HttpResponse.json(ethSend));
    renderRequest(emptyWallet, { estimatedFeeInBaseUnits: "1000000000" });

    expect(await screen.findByText("Estimated fees: 0.000000001 ETH")).toBeVisible();
  });

  it("should show no fee once the send is resolved", async () => {
    getIntent.mockImplementation(() => HttpResponse.json({ ...ethSend, status: "success" }));
    renderRequest(emptyWallet, { estimatedFeeInBaseUnits: "21000000000000" });

    expect(await screen.findByText("Accepted")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-request-estimated-fee")).toBeNull();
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

  describe("swap quote", () => {
    const onRetry = jest.fn();
    const liveQuote = (
      quote: Partial<NonNullable<IntentRequestProps["liveSwapQuote"]>>,
    ): Partial<IntentRequestProps> => ({
      liveSwapQuote: { status: "answered", isRetrying: false, onRetry, ...quote },
    });

    beforeEach(() => onRetry.mockReset());

    it("should block a swap that has no route and offer to try again", async () => {
      const user = userEvent.setup();
      renderRequest(walletWithSender, liveQuote({ status: "failed", blockReason: "no_route" }));

      expect(await screen.findByText("No route available")).toBeVisible();
      expect(
        screen.getByText("This is usually temporary. Try again in a moment, or reject this swap."),
      ).toBeVisible();
      expect(screen.getByTestId("agent-intent-request-review")).toBeDisabled();
      await user.press(screen.getByText("Try again"));

      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it("should let the user review a swap whose token approval this app can send", async () => {
      renderRequest(
        walletWithSender,
        liveQuote({ toAmount: "1643.31", blockReason: "approval_required", approvalOffered: true }),
      );

      expect(await screen.findByTestId("agent-intent-request-review")).toBeEnabled();
      expect(screen.queryByTestId("agent-intent-request-swap-block")).toBeNull();
    });

    it("should say why a token approval cannot be sent from here", async () => {
      renderRequest(
        walletWithSender,
        liveQuote({
          toAmount: "1643.31",
          blockReason: "approval_required",
          unofferedApproval: { reason: "allowance_left" },
        }),
      );

      expect(await screen.findByText("Token approval required before this swap")).toBeVisible();
      expect(
        screen.getByText("Reset your ETH allowance to 0 first, then come back."),
      ).toBeVisible();
      expect(screen.getByTestId("agent-intent-request-review")).toBeDisabled();
    });

    it.each([
      ["current", "Step in progress"],
      ["unconfirmed", "Step not confirmed"],
      ["done", "Step completed"],
    ] as const)("should show the %s USDT reset step of a pending swap", async (state, label) => {
      renderRequest(
        emptyWallet,
        liveQuote({ toAmount: "1643.31", allowanceReset: { ticker: "USDT", state } }),
      );

      const step = await screen.findByTestId("agent-intent-request-allowance-reset");
      expect(within(step).getByText("Reset USDT approval")).toBeVisible();
      expect(
        within(step).getByText("USDT must be reset to 0 before a new amount can be approved."),
      ).toBeVisible();
      expect(within(step).getByLabelText(label)).toBeVisible();
    });

    it("should not show a reset step on a resolved swap", async () => {
      getIntent.mockImplementation(() => HttpResponse.json({ ...swap, status: "success" }));
      renderRequest(emptyWallet, liveQuote({ allowanceReset: { ticker: "USDT", state: "done" } }));

      expect(await screen.findByText("Accepted")).toBeVisible();
      expect(screen.queryByTestId("agent-intent-request-allowance-reset")).toBeNull();
    });

    it("should offer to load the token to approve again", async () => {
      const user = userEvent.setup();
      const onRetrySoldToken = jest.fn();
      renderRequest(
        emptyWallet,
        liveQuote({
          toAmount: "1643.31",
          blockReason: "approval_required",
          unofferedApproval: {
            reason: "sold_token_unavailable",
            retry: { isRetrying: false, onRetry: onRetrySoldToken },
          },
        }),
      );

      expect(
        await screen.findByText("The details of the token to approve couldn't be loaded."),
      ).toBeVisible();
      await user.press(screen.getByText("Try again"));

      expect(onRetrySoldToken).toHaveBeenCalledTimes(1);
      expect(onRetry).not.toHaveBeenCalled();
    });

    it("should block a swap that needs a token approval, without a retry", async () => {
      renderRequest(
        walletWithSender,
        liveQuote({ toAmount: "1643.31", blockReason: "approval_required" }),
      );

      expect(await screen.findByText("Token approval required before this swap")).toBeVisible();
      expect(screen.queryByText("Try again")).toBeNull();
      expect(screen.getByTestId("agent-intent-request-review")).toBeDisabled();
    });

    it("should wait for the live quote before the review", async () => {
      renderRequest(walletWithSender, liveQuote({ status: "pending" }));

      expect(await screen.findByTestId("agent-intent-request-review")).toBeDisabled();
      expect(screen.queryByTestId("agent-intent-request-swap-block")).toBeNull();
    });

    it("should block a swap whose sending account is not in the wallet while its quote is pending", async () => {
      renderRequest(emptyWallet, liveQuote({ status: "pending" }));

      expect(await screen.findByText("This account isn't in Ledger Wallet")).toBeVisible();
      expect(screen.getByTestId("agent-intent-request-review")).toBeDisabled();
    });

    it("should let the user review a swap whose live quote answered", async () => {
      renderRequest(walletWithSender, liveQuote({ toAmount: "1643.31" }));

      expect(await screen.findByTestId("agent-intent-request-review")).toBeEnabled();
      expect(screen.queryByTestId("agent-intent-request-quote-update")).toBeNull();
    });

    it("should receive the live quote's amount and say how it moved from the proposal", async () => {
      renderRequest(emptyWallet, liveQuote({ toAmount: "1627.04" }));

      expect(await screen.findByText("1,627.04 USDC")).toBeVisible();
      expect(screen.getByText("Quote updated")).toBeVisible();
      expect(
        screen.getByText(
          "You would now receive 1,627.04 USDC. The agent proposed 1,643.31 USDC (-0.99%).",
        ),
      ).toBeVisible();
    });

    it("should block a swap the sending account can no longer pay for", async () => {
      renderRequest(
        {
          ...walletWithSender,
          accountBalances: senderBalances({ ethereum: "500000000000000000" }),
        },
        liveQuote({ toAmount: "1643.31" }),
      );

      expect(await screen.findByText("Balance no longer sufficient")).toBeVisible();
      expect(screen.getByTestId("agent-intent-request-review")).toBeDisabled();
    });

    it("should block a sale of <network>/native the sending account can no longer pay for", async () => {
      getIntent.mockImplementation(() =>
        HttpResponse.json({ ...swap, intent: { ...swap.intent, fromAsset: "ethereum/native" } }),
      );
      renderRequest(
        {
          ...walletWithSender,
          accountBalances: senderBalances({ ethereum: "500000000000000000" }),
        },
        liveQuote({ toAmount: "1643.31" }),
      );

      expect(await screen.findByText("Balance no longer sufficient")).toBeVisible();
      expect(screen.getByTestId("agent-intent-request-review")).toBeDisabled();
    });

    it("should say why the last review was blocked and let the user review again", async () => {
      renderRequest(
        walletWithSender,
        liveQuote({ toAmount: "1643.31", attemptBlockReason: "value_mismatch" }),
      );

      expect(
        await screen.findByText(
          "The provider's transaction would send a different amount than this swap states",
        ),
      ).toBeVisible();
      expect(screen.getByTestId("agent-intent-request-review")).toBeEnabled();
    });

    it("should leave an approval block of the last review to the live quote", async () => {
      renderRequest(
        walletWithSender,
        liveQuote({ toAmount: "1643.31", attemptBlockReason: "approval_required" }),
      );

      expect(await screen.findByTestId("agent-intent-request-review")).toBeEnabled();
      expect(screen.queryByTestId("agent-intent-request-swap-block")).toBeNull();
    });

    it("should show the estimated fee of a swap in USD", async () => {
      renderRequest(
        { ...emptyWallet, countervalues: usdRates([ETHEREUM, 3000]) },
        { ...liveQuote({ toAmount: "1643.31" }), estimatedFeeInBaseUnits: "4200000000000000" },
      );

      expect(await screen.findByText("Estimated fees: $12.60")).toBeVisible();
    });

    it("should show the estimated fee of a token swap in USD", async () => {
      getIntent.mockImplementation(() =>
        HttpResponse.json(
          mockAgentIntentRecord({
            intent: mockSwapOperation({
              fromAsset: USDC.id,
              toAsset: "ethereum/erc20/usd_tether__erc20_",
              fromAmount: "100",
              toAmount: "99.9",
            }),
          }),
        ),
      );
      renderRequest(
        { ...emptyWallet, countervalues: usdRates([ETHEREUM, 3000], [USDC, 1]) },
        { ...liveQuote({ toAmount: "99.9" }), estimatedFeeInBaseUnits: "4200000000000000" },
      );

      expect(await screen.findByText("Estimated fees: $12.60")).toBeVisible();
    });

    it("should show the providers' disclaimer on a pending swap", async () => {
      getIntent.mockImplementation(() =>
        HttpResponse.json({ ...swap, intent: { ...swap.intent, description: undefined } }),
      );
      renderRequest();

      expect(
        await screen.findByText(
          "Crypto transaction services are provided by third-party service providers.",
        ),
      ).toBeVisible();
    });
  });

  it("should call back on review", async () => {
    const user = userEvent.setup();
    const { onReview, onReject } = renderRequest(walletWithSender);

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

  it("should say the sending account is not in the wallet and keep the review closed", async () => {
    getIntent.mockImplementation(() => HttpResponse.json(ethSend));
    renderRequest(emptyWallet);

    const banner = await screen.findByTestId("agent-intent-request-sender-missing");
    expect(within(banner).getByText("This account isn't in Ledger Wallet")).toBeVisible();
    expect(
      within(banner).getByText(
        "To review this request, add its sending account to Ledger Wallet or turn on Ledger Sync.",
      ),
    ).toBeVisible();
    expect(screen.getByTestId("agent-intent-request-review")).toBeDisabled();
  });

  it("should not warn about the sending account when it is in the wallet", async () => {
    getIntent.mockImplementation(() => HttpResponse.json(ethSend));
    renderRequest(walletWithSender);

    expect(await screen.findByTestId("agent-intent-request-review")).toBeEnabled();
    expect(screen.queryByTestId("agent-intent-request-sender-missing")).toBeNull();
  });

  it("should not warn about the sending account of a resolved request", async () => {
    getIntent.mockImplementation(() => HttpResponse.json({ ...ethSend, status: "success" }));
    renderRequest(emptyWallet);

    expect(await screen.findByText("Accepted")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-request-sender-missing")).toBeNull();
  });

  it("should show the state of a resolved request instead of the review", async () => {
    getIntent.mockImplementation(() => HttpResponse.json({ ...swap, status: "success" }));
    renderRequest();

    const status = await screen.findByTestId("agent-intent-request-status");
    expect(within(status).getByText("Accepted")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-request-review")).toBeNull();
    expect(screen.queryByTestId("agent-intent-request-reject")).toBeNull();
  });

  it("should open the transaction of a resolved request in the explorer", async () => {
    const hash = "0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060";
    getIntent.mockImplementation(() =>
      HttpResponse.json({ ...swap, status: "success", context: { transactionId: hash } }),
    );
    const user = userEvent.setup();
    const { onOpenUrl } = renderRequest();

    await user.press(await screen.findByText("View in explorer"));

    expect(onOpenUrl).toHaveBeenCalledWith(`https://etherscan.io/tx/${hash}`);
  });

  it("should not offer the explorer for a request that has no transaction", async () => {
    getIntent.mockImplementation(() => HttpResponse.json({ ...swap, status: "rejected" }));
    renderRequest();

    expect(await screen.findByText("Rejected")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-request-explorer")).toBeNull();
  });

  it("should offer the explorer once a later read of the request brings its transaction", async () => {
    jest.useFakeTimers();
    try {
      const hash = "0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060";
      getIntent.mockImplementation(() => HttpResponse.json({ ...swap, status: "broadcast" }));
      renderRequest();
      expect(await screen.findByText("Broadcasted")).toBeVisible();
      expect(screen.queryByTestId("agent-intent-request-explorer")).toBeNull();
      getIntent.mockImplementation(() =>
        HttpResponse.json({ ...swap, status: "success", context: { transactionId: hash } }),
      );

      await act(() => jest.advanceTimersByTimeAsync(AGENT_INTENT_REFRESH_INTERVAL_MS));

      expect(await screen.findByTestId("agent-intent-request-explorer")).toBeVisible();
      expect(screen.getByText("Accepted")).toBeVisible();
    } finally {
      jest.useRealTimers();
    }
  });

  it("should stop reading again a request that can no longer change", async () => {
    jest.useFakeTimers();
    try {
      getIntent.mockImplementation(() => HttpResponse.json({ ...swap, status: "rejected" }));
      renderRequest();
      await screen.findByText("Rejected");

      await act(() => jest.advanceTimersByTimeAsync(AGENT_INTENT_REFRESH_INTERVAL_MS * 3));

      expect(getIntent).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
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
