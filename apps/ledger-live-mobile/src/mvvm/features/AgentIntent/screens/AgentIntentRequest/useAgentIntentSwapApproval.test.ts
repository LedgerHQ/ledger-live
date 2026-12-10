import BigNumber from "bignumber.js";
import { Linking } from "react-native";
import type { AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import { mockSwapOperation } from "@domain/entity-agent-intent/schema.mock";
import type { SwapPreparationPorts, SwapQuote } from "@features/platform-agent-intent/swap";
import { createIntent } from "@features/platform-device-intent";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import type { Account, SignedOperation } from "@ledgerhq/types-live";
import { act, renderHook, waitFor } from "@tests/test-renderer";
import { urls } from "~/utils/urls";
import { useAgentIntentSwapPorts } from "../../hooks/useAgentIntentSwapPorts";
import type { LiveSwapQuote } from "./useAgentIntentLiveSwapQuote";
import { useAgentIntentSwapApproval, type SwapApprovalStage } from "./useAgentIntentSwapApproval";

const mockDispatch = jest.fn();
const mockFindTokenById = jest.fn();
const mockBroadcast = jest.fn();
jest.mock("~/context/hooks", () => ({
  ...jest.requireActual("~/context/hooks"),
  useDispatch: () => mockDispatch,
}));
jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  ...jest.requireActual("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore"),
  getCryptoAssetsStore: () => ({ findTokenById: mockFindTokenById }),
}));
jest.mock("@ledgerhq/live-common/hooks/useBroadcast", () => ({
  useBroadcast: () => mockBroadcast,
}));
jest.mock("@ledgerhq/live-common/bridge/index", () => ({ getAccountBridge: jest.fn() }));
jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(async () => ({ deviceInitialization: true })),
}));
jest.mock("@features/platform-device-intent", () => ({
  ...jest.requireActual("@features/platform-device-intent"),
  createIntent: jest.fn((definition: unknown, input: unknown, options: unknown) => ({
    definition,
    input,
    options,
  })),
}));
jest.mock("../../hooks/useAgentIntentSwapPorts", () => ({ useAgentIntentSwapPorts: jest.fn() }));

const ROUTER = "0x111111125421ca6dc452d289314280a0f8842a65";
const OTHER_ROUTER = "0x2222222222222222222222222222222222222222";
const USDC_CONTRACT = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const USDT_CONTRACT = "0xdac17f958d2ee523a2206206994597c13d831ec7";
const USDT_RESET = `0x095ea7b3${ROUTER.slice(2).padStart(64, "0")}${"0".repeat(64)}`;
const ACCOUNT = { id: "js:2:ethereum:0x71C7", currency: { family: "evm" } } as Account;
const SIGNED = { operation: { id: "signed" } } as unknown as SignedOperation;
const PORTS = { tokenDecimals: jest.fn(async () => 6) } as unknown as SwapPreparationPorts;

const APPROVAL_QUOTE: SwapQuote = {
  provider: "oneinch",
  providerType: "DEX",
  type: "float",
  fromAmount: "10",
  toAmount: "0.003",
  approvalRequired: true,
  allowanceSpender: ROUTER,
  allowanceToken: USDC_CONTRACT,
};

const APPROVED_QUOTE_WITHOUT_ALLOWANCE: SwapQuote = {
  provider: "oneinch",
  providerType: "DEX",
  type: "float",
  fromAmount: "10",
  toAmount: "0.003",
  approvalRequired: false,
};

const USDT_RESETTABLE_QUOTE: SwapQuote = {
  ...APPROVAL_QUOTE,
  allowanceToken: USDT_CONTRACT,
  allowanceAmount: 5n,
  approvalAmount: 0n,
  approvalCalldata: USDT_RESET,
};

const USDT_RESET_CONFIRMING_QUOTE: SwapQuote = {
  ...APPROVAL_QUOTE,
  allowanceToken: USDT_CONTRACT,
  allowanceAmount: 0n,
};

const FAILED_REFRESH: LiveSwapQuote = { status: "failed", blockReason: "quote_unavailable" };

const bridge = {
  createTransaction: jest.fn(() => ({ family: "evm" })),
  updateTransaction: jest.fn((transaction: object, patch: object) => ({
    ...transaction,
    ...patch,
  })),
  prepareTransaction: jest.fn(async (_account: Account, transaction: object) => transaction),
  getTransactionStatus: jest.fn(async () => ({ errors: {} as Record<string, Error> })),
};

let senderCount = 0;

function swapSelling(fromAsset: string) {
  senderCount += 1;
  return mockSwapOperation({
    fromAsset,
    toAsset: "ethereum",
    fromAmount: "10",
    toAmount: "0.003",
    provider: "oneinch",
    sender: `0x${senderCount.toString(16).padStart(40, "0")}`,
  });
}

function answered(quote: SwapQuote, answeredAt = 1): LiveSwapQuote {
  return {
    status: "answered",
    quote,
    blockReason: quote.approvalRequired ? "approval_required" : undefined,
    answeredAt,
  };
}

function renderApproval(swap = swapSelling("ethereum/erc20/usd__coin"), quote = APPROVAL_QUOTE) {
  const onReviewSwap = jest.fn();
  const onSent = jest.fn();
  let props: { swap: AgentIntentSwapOperation | undefined; liveQuote: LiveSwapQuote } = {
    swap,
    liveQuote: answered(quote),
  };
  const rendered = renderHook(() =>
    useAgentIntentSwapApproval({
      intentId: "intent-1" as never,
      swap: props.swap,
      account: ACCOUNT,
      liveQuote: props.liveQuote,
      onReviewSwap,
      onSent,
    }),
  );
  const update = (next: Partial<typeof props>) => {
    props = { ...props, ...next };
    rendered.rerender({});
  };
  const answer = (liveQuote: LiveSwapQuote) => update({ liveQuote });
  return { ...rendered, onReviewSwap, onSent, answer, update };
}

function stageOf<Step extends SwapApprovalStage["step"]>(
  stage: SwapApprovalStage | undefined,
  step: Step,
): Extract<SwapApprovalStage, { step: Step }> {
  expect(stage?.step).toBe(step);
  return stage as Extract<SwapApprovalStage, { step: Step }>;
}

function lastIntentResult() {
  const options = jest.mocked(createIntent).mock.lastCall![2] as {
    onResult: (signed: SignedOperation) => void;
  };
  return options.onResult;
}

async function sendApproval(result: { current: ReturnType<typeof useAgentIntentSwapApproval> }) {
  await waitFor(() => expect(result.current.approvalOffered).toBe(true));
  await act(async () => stageOf(result.current.sheet.stage, "offer").onApprove());
  act(() => lastIntentResult()(SIGNED));
  await act(async () => result.current.sheet.onIntentJobComplete());
}

async function renderSentUsdtReset() {
  mockFindTokenById.mockResolvedValue({ contractAddress: USDT_CONTRACT, name: "Tether USD" });
  const rendered = renderApproval(
    swapSelling("ethereum/erc20/usd_tether__erc20_"),
    USDT_RESETTABLE_QUOTE,
  );
  const { result } = rendered;
  await waitFor(() => expect(result.current.sheet.stage?.step).toBe("reset"));
  await act(async () => stageOf(result.current.sheet.stage, "reset").onReset());
  act(() => lastIntentResult()(SIGNED));
  await act(async () => result.current.sheet.onIntentJobComplete());
  return rendered;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useAgentIntentSwapPorts).mockReturnValue(PORTS);
  jest.mocked(getAccountBridge).mockResolvedValue(bridge as never);
  mockFindTokenById.mockResolvedValue({ contractAddress: USDC_CONTRACT, name: "USD Coin" });
  mockBroadcast.mockResolvedValue({ hash: "0xapproval" });
});

describe("useAgentIntentSwapApproval", () => {
  it("should offer to approve the sold token for the quote's provider", async () => {
    const { result } = renderApproval();

    await waitFor(() => expect(result.current.approvalOffered).toBe(true));
    expect(stageOf(result.current.sheet.stage, "offer")).toMatchObject({
      provider: "1inch",
      amount: "10",
      ticker: "USDC",
      token: { contract: USDC_CONTRACT, name: "USD Coin" },
    });
  });

  it("should open the article on token approvals from the offer", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { result } = renderApproval();
    await waitFor(() => expect(result.current.approvalOffered).toBe(true));

    act(() => stageOf(result.current.sheet.stage, "offer").onLearnMore());

    expect(openURL).toHaveBeenCalledWith(urls.tokenApprovals);
  });

  it("should open the sheet on request", async () => {
    const { result } = renderApproval();
    await waitFor(() => expect(result.current.approvalOffered).toBe(true));

    act(() => result.current.openSheet());

    expect(result.current.sheet.isOpen).toBe(true);
  });

  it("should say why no approval is offered when the quote approves another token", async () => {
    mockFindTokenById.mockResolvedValue({ contractAddress: USDT_CONTRACT });
    const { result } = renderApproval();

    await waitFor(() =>
      expect(result.current.unofferedApproval).toEqual({ reason: "approves_another_token" }),
    );
    expect(result.current.approvalOffered).toBe(false);
    expect(result.current.sheet.stage).toBeUndefined();
  });

  it("should offer to load the sold token again when it could not be loaded", async () => {
    mockFindTokenById.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderApproval();

    await waitFor(() =>
      expect(result.current.unofferedApproval?.reason).toBe("sold_token_unavailable"),
    );
    act(() => result.current.unofferedApproval?.retry?.onRetry());

    await waitFor(() => expect(result.current.approvalOffered).toBe(true));
    expect(mockFindTokenById).toHaveBeenCalledTimes(2);
  });

  it("should sign an approval of the swapped amount on the token contract, then wait for it", async () => {
    const { result, onSent } = renderApproval();
    await waitFor(() => expect(result.current.approvalOffered).toBe(true));

    await act(async () => stageOf(result.current.sheet.stage, "offer").onApprove());

    expect(bridge.updateTransaction).toHaveBeenCalledWith(
      { family: "evm" },
      {
        recipient: USDC_CONTRACT,
        amount: new BigNumber(0),
        data: Buffer.from(
          `095ea7b3${ROUTER.slice(2).padStart(64, "0")}${"989680".padStart(64, "0")}`,
          "hex",
        ),
      },
    );
    expect(result.current.sheet.signing).toBeDefined();
    expect(result.current.sheet.isOpen).toBe(false);

    act(() => lastIntentResult()(SIGNED));
    await act(async () => result.current.sheet.onIntentJobComplete());

    expect(mockBroadcast).toHaveBeenCalledWith(SIGNED);
    expect(mockDispatch).toHaveBeenCalled();
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(result.current.sheet.signing).toBeUndefined();
    expect(result.current.sheet.stage).toEqual({
      step: "waiting",
      ticker: "USDC",
      resetting: false,
    });
    expect(result.current.isAwaitingConfirmation).toBe(true);
  });

  it("should confirm the approval once a later quote needs none, then review the swap", async () => {
    const { result, answer, onReviewSwap } = renderApproval();
    await waitFor(() => expect(result.current.approvalOffered).toBe(true));
    await act(async () => stageOf(result.current.sheet.stage, "offer").onApprove());
    act(() => lastIntentResult()(SIGNED));
    await act(async () => result.current.sheet.onIntentJobComplete());

    answer(
      answered(
        { ...APPROVAL_QUOTE, approvalRequired: false, allowanceAmount: 10_000_000n },
        Date.now() + 1_000,
      ),
    );

    await waitFor(() => expect(result.current.sheet.stage?.step).toBe("confirmed"));
    expect(result.current.isAwaitingConfirmation).toBe(false);
    act(() => stageOf(result.current.sheet.stage, "confirmed").onReviewSwap());

    expect(onReviewSwap).toHaveBeenCalledTimes(1);
    expect(result.current.sheet.isOpen).toBe(false);
  });

  it("should reopen the offer when the user cancels the signature", async () => {
    const { result } = renderApproval();
    await waitFor(() => expect(result.current.approvalOffered).toBe(true));
    act(() => result.current.openSheet());
    await act(async () => stageOf(result.current.sheet.stage, "offer").onApprove());
    act(() => result.current.sheet.onClose());

    act(() => result.current.sheet.onUserCancel());

    expect(result.current.sheet.signing).toBeUndefined();
    expect(result.current.sheet.stage?.step).toBe("offer");
    expect(result.current.sheet.isOpen).toBe(true);
    expect(mockBroadcast).not.toHaveBeenCalled();
  });

  it("should keep the sheet requested while the signature hides it, then show the wait", async () => {
    const { result } = renderApproval();
    await waitFor(() => expect(result.current.approvalOffered).toBe(true));
    act(() => result.current.openSheet());
    await act(async () => stageOf(result.current.sheet.stage, "offer").onApprove());

    act(() => result.current.sheet.onClose());

    expect(result.current.sheet.isOpen).toBe(false);
    act(() => lastIntentResult()(SIGNED));
    await act(async () => result.current.sheet.onIntentJobComplete());
    expect(result.current.sheet.stage?.step).toBe("waiting");
    expect(result.current.sheet.isOpen).toBe(true);
  });

  it("should leave the signature unsent when the request stops being pending meanwhile", async () => {
    const { result, update, onSent } = renderApproval();
    await waitFor(() => expect(result.current.approvalOffered).toBe(true));
    await act(async () => stageOf(result.current.sheet.stage, "offer").onApprove());
    update({ swap: undefined });

    act(() => lastIntentResult()(SIGNED));
    await act(async () => result.current.sheet.onIntentJobComplete());

    expect(mockBroadcast).not.toHaveBeenCalled();
    expect(onSent).not.toHaveBeenCalled();
    expect(result.current.sheet.signing).toBeUndefined();
  });

  it("should keep waiting for a sent approval through a failed quote refresh", async () => {
    const { result, answer } = renderApproval();
    await sendApproval(result);

    answer(FAILED_REFRESH);

    expect(result.current.sheet.stage).toEqual({
      step: "waiting",
      ticker: "USDC",
      resetting: false,
    });
    expect(result.current.isAwaitingConfirmation).toBe(true);
  });

  it("should keep waiting, not offer again, while the quote still asks for the approval its allowance covers", async () => {
    const { result, answer } = renderApproval();
    await sendApproval(result);

    answer(answered({ ...APPROVAL_QUOTE, allowanceAmount: 10_000_000n }, Date.now() + 1_000));

    expect(result.current.sheet.stage).toEqual({
      step: "waiting",
      ticker: "USDC",
      resetting: false,
    });
    expect(result.current.isAwaitingConfirmation).toBe(true);
  });

  it("should confirm the approval when the approved quote no longer names the allowance", async () => {
    const { result, answer } = renderApproval();
    await sendApproval(result);

    answer(answered(APPROVED_QUOTE_WITHOUT_ALLOWANCE, Date.now() + 1_000));

    await waitFor(() => expect(result.current.sheet.stage?.step).toBe("confirmed"));
    expect(result.current.isAwaitingConfirmation).toBe(false);
  });

  it("should not take an approval sent to one spender for a quote through another", async () => {
    const { result, answer } = renderApproval();
    await sendApproval(result);

    answer(answered({ ...APPROVAL_QUOTE, allowanceSpender: OTHER_ROUTER }, Date.now() + 1_000));

    expect(stageOf(result.current.sheet.stage, "offer").unconfirmedHash).toBeUndefined();
    expect(result.current.isAwaitingConfirmation).toBe(false);
  });

  it("should forget the sent approval when the swap changes", async () => {
    const { result, update } = renderApproval();
    await sendApproval(result);

    update({ swap: swapSelling("ethereum/erc20/usd__coin"), liveQuote: FAILED_REFRESH });

    expect(result.current.sheet.stage).toBeUndefined();
    expect(result.current.isAwaitingConfirmation).toBe(false);
  });

  it("should show a failed broadcast, then offer the approval again once closed", async () => {
    mockBroadcast.mockRejectedValue(new Error("rejected by the node"));
    const { result, onSent } = renderApproval();
    await waitFor(() => expect(result.current.approvalOffered).toBe(true));
    await act(async () => stageOf(result.current.sheet.stage, "offer").onApprove());
    act(() => lastIntentResult()(SIGNED));

    await act(async () => result.current.sheet.onIntentJobComplete());

    expect(result.current.sheet.stage?.step).toBe("failed");
    expect(onSent).not.toHaveBeenCalled();

    act(() => result.current.sheet.onClose());

    expect(result.current.sheet.stage?.step).toBe("offer");
  });

  it("should not sign an approval whose fees could not be estimated, and offer it again once closed", async () => {
    bridge.getTransactionStatus.mockResolvedValueOnce({
      errors: { gasPrice: new Error("FeeNotLoaded") },
    });
    const { result } = renderApproval();
    await waitFor(() => expect(result.current.approvalOffered).toBe(true));

    await act(async () => stageOf(result.current.sheet.stage, "offer").onApprove());

    expect(createIntent).not.toHaveBeenCalled();
    expect(result.current.sheet.stage?.step).toBe("failed");

    act(() => result.current.sheet.onClose());
    await act(async () => stageOf(result.current.sheet.stage, "offer").onApprove());

    expect(bridge.prepareTransaction).toHaveBeenCalledTimes(2);
    expect(createIntent).toHaveBeenCalledTimes(1);
  });

  it("should reset a USDT allowance with the quote's own reset before approving", async () => {
    mockFindTokenById.mockResolvedValue({ contractAddress: USDT_CONTRACT, name: "Tether USD" });
    const resettable: SwapQuote = {
      ...APPROVAL_QUOTE,
      allowanceToken: USDT_CONTRACT,
      allowanceAmount: 5n,
      approvalAmount: 0n,
      approvalCalldata: USDT_RESET,
    };
    const { result } = renderApproval(swapSelling("ethereum/erc20/usd_tether__erc20_"), resettable);
    await waitFor(() => expect(result.current.sheet.stage?.step).toBe("reset"));

    await act(async () => stageOf(result.current.sheet.stage, "reset").onReset());

    expect(bridge.updateTransaction).toHaveBeenCalledWith(
      { family: "evm" },
      expect.objectContaining({
        recipient: USDT_CONTRACT,
        data: Buffer.from(USDT_RESET.slice(2), "hex"),
      }),
    );
    expect(PORTS.tokenDecimals).not.toHaveBeenCalled();
  });

  it("should show the USDT reset step as current, then unconfirmed once sent, then done once confirmed", async () => {
    mockFindTokenById.mockResolvedValue({ contractAddress: USDT_CONTRACT, name: "Tether USD" });
    const { result, answer } = renderApproval(
      swapSelling("ethereum/erc20/usd_tether__erc20_"),
      USDT_RESETTABLE_QUOTE,
    );
    await waitFor(() =>
      expect(result.current.allowanceReset).toEqual({ ticker: "USDT", state: "current" }),
    );

    await act(async () => stageOf(result.current.sheet.stage, "reset").onReset());
    act(() => lastIntentResult()(SIGNED));
    await act(async () => result.current.sheet.onIntentJobComplete());

    expect(result.current.allowanceReset?.state).toBe("unconfirmed");

    answer(answered(USDT_RESET_CONFIRMING_QUOTE, Date.now() + 1_000));

    await waitFor(() => expect(result.current.allowanceReset?.state).toBe("done"));
  });

  it("should keep a sent reset unconfirmed through a failed quote refresh", async () => {
    const { result, answer } = await renderSentUsdtReset();

    answer(FAILED_REFRESH);

    expect(result.current.allowanceReset).toEqual({ ticker: "USDT", state: "unconfirmed" });
    expect(result.current.sheet.stage).toEqual({
      step: "waiting",
      ticker: "USDT",
      resetting: true,
    });
  });

  it("should keep a confirmed reset done through a failed quote refresh", async () => {
    const { result, answer } = await renderSentUsdtReset();
    answer(answered(USDT_RESET_CONFIRMING_QUOTE, Date.now() + 1_000));
    await waitFor(() => expect(result.current.allowanceReset?.state).toBe("done"));

    answer(FAILED_REFRESH);

    expect(result.current.allowanceReset).toEqual({ ticker: "USDT", state: "done" });
  });

  it("should not show a reset step when the quote only asks for an approval", async () => {
    const { result } = renderApproval();

    await waitFor(() => expect(result.current.approvalOffered).toBe(true));
    expect(result.current.allowanceReset).toBeUndefined();
  });
});
