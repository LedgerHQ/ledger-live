import { Linking } from "react-native";
import { useGetAgentIntentQuery, useRejectAgentIntentMutation } from "@domain/api-agent-intent";
import type { AgentIntentRecord } from "@domain/entity-agent-intent";
import { SwapBlockedError, type SwapQuote } from "@features/platform-agent-intent/swap";
import type {
  AgentIntentBroadcastOutcome,
  AgentIntentSignIntentJobState,
  AgentIntentSignIntentResult,
} from "@features/platform-intent-agent-intent-sign";
import { DeviceFlowFailureType, type DeviceFlowFailure } from "@ledgerhq/live-dmk-shared";
import { track, trackPage } from "@shared/analytics";
import type { Account } from "@ledgerhq/types-live";
import { act, renderHook } from "@tests/test-renderer";
import { agentIntents } from "~/mocks/agentIntent/data";
import {
  useAgentIntentEstimatedFee,
  useAgentIntentEstimatedSwapFee,
} from "./useAgentIntentEstimatedFee";
import { useAgentIntentLiveSwapQuote, type LiveSwapQuote } from "./useAgentIntentLiveSwapQuote";
import { useAgentIntentSwapApproval } from "./useAgentIntentSwapApproval";
import { useAgentIntentRequestScreenViewModel } from "./useAgentIntentRequestScreenViewModel";
import {
  useAgentIntentSigningTarget,
  type AgentIntentSigningTarget,
} from "./useAgentIntentSigningTarget";

const mockNavigation = { goBack: jest.fn(), setOptions: jest.fn() };
let mockIntentId = "";
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => mockNavigation,
  useRoute: () => ({ params: { intentId: mockIntentId } }),
}));
jest.mock("@domain/api-agent-intent", () => ({
  useGetAgentIntentQuery: jest.fn(),
  useRejectAgentIntentMutation: jest.fn(),
}));
jest.mock("@shared/analytics", () => ({ track: jest.fn(), trackPage: jest.fn() }));
jest.mock("./useAgentIntentSigningTarget", () => ({ useAgentIntentSigningTarget: jest.fn() }));
jest.mock("./useAgentIntentEstimatedFee", () => ({
  useAgentIntentEstimatedFee: jest.fn(),
  useAgentIntentEstimatedSwapFee: jest.fn(),
}));
jest.mock("./useAgentIntentLiveSwapQuote", () => ({
  ...jest.requireActual("./useAgentIntentLiveSwapQuote"),
  useAgentIntentLiveSwapQuote: jest.fn(),
}));
jest.mock("./useAgentIntentSwapApproval", () => ({ useAgentIntentSwapApproval: jest.fn() }));

const [sendSol, swapEthUsdc, sendEth, acceptedSend] = agentIntents;
const TARGET: AgentIntentSigningTarget = {
  account: { id: "js:2:ethereum:0x71C7" } as Account,
  derivationPath: "44'/60'/0'/0/0",
  signer: { family: "evm", signTransaction: jest.fn() },
};
const SUBMITTED: AgentIntentSignIntentResult = {
  type: "submitted",
  transactionId: "0xabc",
  outcome: "success",
};

const REFUSED: AgentIntentSignIntentJobState = { type: "refused", retry: jest.fn() };

const LIVE_QUOTE: SwapQuote = {
  provider: "oneinch",
  providerType: "DEX",
  type: "float",
  fromAmount: "0.5",
  toAmount: "1630.2",
  gasLimit: "180000",
  approvalRequired: false,
};

const ANSWERED: LiveSwapQuote = {
  status: "answered",
  quote: LIVE_QUOTE,
  blockReason: undefined,
  answeredAt: 2_000,
};

const rejectIntent = jest.fn();
const refreshLiveQuote = jest.fn();

function watchLiveQuote(liveQuote: LiveSwapQuote | undefined, isFetching = false) {
  jest
    .mocked(useAgentIntentLiveSwapQuote)
    .mockReturnValue({ liveQuote, isFetching, refresh: refreshLiveQuote });
}

const openApprovalSheet = jest.fn();
const APPROVAL_SHEET = {
  isOpen: false,
  stage: undefined,
  signing: undefined,
  onClose: jest.fn(),
  onIntentJobComplete: jest.fn(),
  onUserCancel: jest.fn(),
};

function offerApproval(overrides: Partial<ReturnType<typeof useAgentIntentSwapApproval>> = {}) {
  jest.mocked(useAgentIntentSwapApproval).mockReturnValue({
    approvalOffered: false,
    unofferedApproval: undefined,
    isAwaitingConfirmation: false,
    sheet: APPROVAL_SHEET,
    openSheet: openApprovalSheet,
    ...overrides,
  });
}

function failSwapReview(error: SwapBlockedError): AgentIntentSignIntentResult {
  return { type: "failed", error, stage: "craft" };
}

function renderViewModel(record: AgentIntentRecord) {
  mockIntentId = record.id;
  jest
    .mocked(useGetAgentIntentQuery)
    .mockReturnValue({ data: record } as unknown as ReturnType<typeof useGetAgentIntentQuery>);
  return renderHook(() => useAgentIntentRequestScreenViewModel());
}

function rejectWith(outcome: Promise<void>) {
  rejectIntent.mockReturnValue({ unwrap: () => outcome });
}

beforeEach(() => {
  jest.mocked(useAgentIntentSigningTarget).mockReturnValue(TARGET);
  jest.mocked(useAgentIntentEstimatedFee).mockReturnValue("21000000000000");
  jest.mocked(useAgentIntentEstimatedSwapFee).mockReturnValue("54000000000000");
  watchLiveQuote(undefined);
  refreshLiveQuote.mockClear();
  openApprovalSheet.mockClear();
  offerApproval();
  jest
    .mocked(useRejectAgentIntentMutation)
    .mockReturnValue([rejectIntent] as unknown as ReturnType<typeof useRejectAgentIntentMutation>);
  rejectIntent.mockReset();
  mockNavigation.goBack.mockClear();
  jest.mocked(track).mockClear();
  jest.mocked(trackPage).mockClear();
});

describe("useAgentIntentRequestScreenViewModel", () => {
  it("should look for the account of the send intent's sender", () => {
    renderViewModel(sendEth);

    expect(useAgentIntentSigningTarget).toHaveBeenLastCalledWith(sendEth.intent);
  });

  it("should give the request the fee its account would pay for the send", () => {
    const { result } = renderViewModel(sendEth);

    expect(useAgentIntentEstimatedFee).toHaveBeenLastCalledWith(TARGET.account, sendEth.intent);
    expect(result.current.request.estimatedFeeInBaseUnits).toBe("21000000000000");
  });

  it("should not estimate the fee of a settled send", () => {
    renderViewModel(acceptedSend);

    expect(useAgentIntentEstimatedFee).toHaveBeenLastCalledWith(undefined, undefined);
  });

  it("should open the sign drawer for a pending send intent", () => {
    const { result } = renderViewModel(sendEth);

    act(() => result.current.request.onReview());

    expect(result.current.signDrawer).toEqual({ target: TARGET, swap: undefined, isOpen: true });
  });

  it("should open the sign drawer with the swap to prepare for a pending swap intent", () => {
    const { result } = renderViewModel(swapEthUsdc);

    act(() => result.current.request.onReview());

    expect(useAgentIntentSigningTarget).toHaveBeenLastCalledWith(swapEthUsdc.intent);
    expect(result.current.signDrawer).toEqual({
      target: TARGET,
      swap: swapEthUsdc.intent,
      isOpen: true,
    });
  });

  it("should not estimate a swap's fee as if it were a send", () => {
    renderViewModel(swapEthUsdc);

    expect(useAgentIntentEstimatedFee).toHaveBeenLastCalledWith(TARGET.account, undefined);
  });

  it.each([["a settled intent", acceptedSend]])("should not sign %s", (_, record) => {
    const { result } = renderViewModel(record);

    act(() => result.current.request.onReview());

    expect(result.current.signDrawer).toBeNull();
  });

  it("should not sign when no account receives on the sender address", () => {
    jest.mocked(useAgentIntentSigningTarget).mockReturnValue(undefined);
    const { result } = renderViewModel(sendSol);

    act(() => result.current.request.onReview());

    expect(result.current.signDrawer).toBeNull();
  });

  it.each<AgentIntentBroadcastOutcome>(["success", "pending", "failed"])(
    "should keep the drawer on a %s broadcast, then go back once closed",
    outcome => {
      const { result } = renderViewModel(sendEth);
      act(() => result.current.request.onReview());

      act(() => result.current.onSignFinish({ ...SUBMITTED, outcome }));

      expect(result.current.signDrawer?.isOpen).toBe(true);
      expect(mockNavigation.goBack).not.toHaveBeenCalled();

      act(() => result.current.onSignCancel(null));
      act(() => result.current.onSignDismissed());

      expect(result.current.signDrawer).toBeNull();
      expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
    },
  );

  it("should drop the drawer when its device initialization fails, so Review can start again", () => {
    const { result } = renderViewModel(sendEth);
    act(() => result.current.request.onReview());

    act(() => result.current.onSignInitializationFailed());

    expect(result.current.signDrawer).toBeNull();
    expect(mockNavigation.goBack).not.toHaveBeenCalled();

    act(() => result.current.request.onReview());

    expect(result.current.signDrawer?.isOpen).toBe(true);
  });

  it("should keep the drawer on a refusal and stay on the request once closed", () => {
    const { result } = renderViewModel(sendEth);
    act(() => result.current.request.onReview());

    act(() => result.current.onSignJobStateChanged(REFUSED));

    expect(result.current.signDrawer?.isOpen).toBe(true);

    act(() => result.current.onSignCancel(null));
    act(() => result.current.onSignDismissed());

    expect(result.current.signDrawer).toBeNull();
    expect(mockNavigation.goBack).not.toHaveBeenCalled();
  });

  it("should reject the intent, then go back", async () => {
    rejectWith(Promise.resolve());
    const { result } = renderViewModel(sendEth);

    await act(async () => result.current.request.onReject());

    expect(rejectIntent).toHaveBeenCalledWith(sendEth.id);
    expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
  });

  it("should stay on the request when the rejection fails", async () => {
    rejectWith(Promise.reject(new Error("illegal_transition")));
    const { result } = renderViewModel(sendEth);

    await act(async () => result.current.request.onReject());

    expect(mockNavigation.goBack).not.toHaveBeenCalled();
  });

  it("should not reject a settled intent", async () => {
    const { result } = renderViewModel(acceptedSend);

    await act(async () => result.current.request.onReject());

    expect(rejectIntent).not.toHaveBeenCalled();
  });

  it("should open a link of the request in the browser", () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { result } = renderViewModel(acceptedSend);

    act(() => result.current.request.onOpenUrl("https://etherscan.io/tx/0xabc"));

    expect(openURL).toHaveBeenCalledWith("https://etherscan.io/tx/0xabc");
  });

  it("should track the review click, then the approval page once the drawer opens", () => {
    const { result } = renderViewModel(sendEth);

    act(() => result.current.request.onReview());

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "review",
      intent: "send",
      page: "Intent Review - Send",
    });
    expect(trackPage).not.toHaveBeenCalled();

    act(() => result.current.onSignOpened());

    expect(trackPage).toHaveBeenCalledWith({
      category: "Modal - Device Action - Intent Approval",
      props: { intent: "send" },
    });
  });

  it("should not track a review that cannot start", () => {
    jest.mocked(useAgentIntentSigningTarget).mockReturnValue(undefined);
    const { result } = renderViewModel(swapEthUsdc);

    act(() => result.current.request.onReview());

    expect(track).not.toHaveBeenCalled();
    expect(trackPage).not.toHaveBeenCalled();
  });

  it("should track the sign result without a cancel when the drawer closes after the submit", () => {
    const { result } = renderViewModel(sendEth);
    act(() => result.current.request.onReview());

    act(() => result.current.onSignFinish(SUBMITTED));
    act(() => result.current.onSignCancel(null));

    expect(track).toHaveBeenCalledWith(
      "intent_signed",
      expect.objectContaining({ intent: "send" }),
    );
    expect(track).toHaveBeenCalledWith(
      "intent_completed",
      expect.objectContaining({ intent: "send" }),
    );
    expect(track).not.toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ button: "cancel" }),
    );
  });

  it("should track the device step cancel once while the signing runs", () => {
    const { result } = renderViewModel(sendEth);
    act(() => result.current.request.onReview());
    jest.mocked(track).mockClear();

    act(() => result.current.onSignCancel(null));
    act(() => result.current.onSignCancel(null));

    expect(jest.mocked(track).mock.calls).toEqual([
      ["button_clicked", expect.objectContaining({ button: "cancel" })],
    ]);
  });

  it.each<Readonly<{ closedFailure: DeviceFlowFailure; errorSource: string }>>([
    {
      closedFailure: {
        failureType: DeviceFlowFailureType.UserRefusedOnDevice,
        countsAsFailure: false,
      },
      errorSource: "device refused",
    },
    {
      closedFailure: {
        failureType: DeviceFlowFailureType.DeviceDisconnected,
        countsAsFailure: true,
      },
      errorSource: "device",
    },
  ])(
    "should track closing the $closedFailure.failureType screen while signing as a failure, not a cancel",
    ({ closedFailure, errorSource }) => {
      const { result } = renderViewModel(sendEth);
      act(() => result.current.request.onReview());
      jest.mocked(track).mockClear();

      act(() => result.current.onSignCancel(closedFailure));

      expect(jest.mocked(track).mock.calls).toEqual([
        ["intent_failed", expect.objectContaining({ intent: "send", errorSource })],
      ]);
      expect(result.current.signDrawer?.isOpen).toBe(false);
    },
  );

  it("should track a refusal once, without a cancel when the drawer closes after it", () => {
    const { result } = renderViewModel(sendEth);
    act(() => result.current.request.onReview());
    jest.mocked(track).mockClear();

    act(() => result.current.onSignJobStateChanged(REFUSED));
    act(() => result.current.onSignCancel(null));

    expect(jest.mocked(track).mock.calls).toEqual([
      ["intent_failed", expect.objectContaining({ intent: "send", errorSource: "device refused" })],
    ]);
  });

  it("should track the cancel of a signing retried after a refusal", () => {
    const { result } = renderViewModel(sendEth);
    act(() => result.current.request.onReview());
    act(() => result.current.onSignJobStateChanged(REFUSED));
    jest.mocked(track).mockClear();

    act(() => result.current.onSignJobStateChanged({ type: "crafting" }));
    act(() => result.current.onSignCancel(null));

    expect(jest.mocked(track).mock.calls).toEqual([
      ["button_clicked", expect.objectContaining({ button: "cancel" })],
    ]);
  });

  it("should track the cancel of a new review after a refusal", () => {
    const { result } = renderViewModel(sendEth);
    act(() => result.current.request.onReview());
    act(() => result.current.onSignJobStateChanged(REFUSED));
    act(() => result.current.onSignCancel(null));
    act(() => result.current.onSignDismissed());

    act(() => result.current.request.onReview());
    act(() => result.current.onSignCancel(null));

    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ button: "cancel" }),
    );
  });

  it("should track the rejection once the service confirms it", async () => {
    rejectWith(Promise.resolve());
    const { result } = renderViewModel(sendEth);

    await act(async () => result.current.request.onReject());

    expect(track).toHaveBeenCalledWith("intent_rejected", {
      intent: "send",
      page: "Intent Review - Send",
    });
  });

  it("should not track a rejection the service refuses", async () => {
    rejectWith(Promise.reject(new Error("illegal_transition")));
    const { result } = renderViewModel(sendEth);

    await act(async () => result.current.request.onReject());

    expect(track).not.toHaveBeenCalled();
  });

  describe("swap quote", () => {
    it("should watch the live quote of a pending swap from its account", () => {
      renderViewModel(swapEthUsdc);

      expect(useAgentIntentLiveSwapQuote).toHaveBeenLastCalledWith(
        swapEthUsdc.intent,
        TARGET.account,
        30_000,
      );
    });

    it("should not watch a live quote for a send", () => {
      renderViewModel(sendEth);

      expect(useAgentIntentLiveSwapQuote).toHaveBeenLastCalledWith(
        undefined,
        TARGET.account,
        30_000,
      );
    });

    it("should give the request the fee of the live quote", () => {
      watchLiveQuote(ANSWERED);
      const { result } = renderViewModel(swapEthUsdc);

      expect(useAgentIntentEstimatedSwapFee).toHaveBeenLastCalledWith(
        TARGET.account,
        swapEthUsdc.intent.type === "swap" ? swapEthUsdc.intent.sender : undefined,
        LIVE_QUOTE,
      );
      expect(result.current.request.estimatedFeeInBaseUnits).toBe("54000000000000");
    });

    it("should not estimate a swap fee before the live quote answers", () => {
      watchLiveQuote({ status: "pending" });
      renderViewModel(swapEthUsdc);

      expect(useAgentIntentEstimatedSwapFee).toHaveBeenLastCalledWith(
        TARGET.account,
        expect.any(String),
        undefined,
      );
    });

    it("should hand the live quote to the request with its retry", () => {
      watchLiveQuote(ANSWERED, true);
      const { result } = renderViewModel(swapEthUsdc);

      expect(result.current.request.liveSwapQuote).toEqual({
        status: "answered",
        toAmount: "1630.2",
        blockReason: undefined,
        attemptBlockReason: undefined,
        approvalOffered: false,
        unofferedApproval: undefined,
        isRetrying: true,
        onRetry: refreshLiveQuote,
      });
    });

    it("should hand a failed live quote with its block reason", () => {
      watchLiveQuote({ status: "failed", blockReason: "no_route" });
      const { result } = renderViewModel(swapEthUsdc);

      expect(result.current.request.liveSwapQuote).toMatchObject({
        status: "failed",
        toAmount: undefined,
        blockReason: "no_route",
      });
    });

    it("should show why a review was blocked until the next review starts", () => {
      watchLiveQuote(ANSWERED);
      const { result } = renderViewModel(swapEthUsdc);

      act(() => result.current.request.onReview());
      act(() =>
        result.current.onSignFinish(failSwapReview(new SwapBlockedError("value_mismatch"))),
      );

      expect(result.current.request.liveSwapQuote?.attemptBlockReason).toBe("value_mismatch");
      expect(refreshLiveQuote).not.toHaveBeenCalled();

      act(() => result.current.request.onReview());

      expect(result.current.request.liveSwapQuote?.attemptBlockReason).toBeUndefined();
    });

    it("should refresh the live quote when the review hit a block the quote decides", () => {
      watchLiveQuote(ANSWERED);
      const { result } = renderViewModel(swapEthUsdc);

      act(() => result.current.request.onReview());
      act(() =>
        result.current.onSignFinish(failSwapReview(new SwapBlockedError("approval_required"))),
      );

      expect(refreshLiveQuote).toHaveBeenCalledTimes(1);
    });

    it("should refresh the live quote instead of blaming the review when its quote request failed", () => {
      watchLiveQuote(ANSWERED);
      const { result } = renderViewModel(swapEthUsdc);

      act(() => result.current.request.onReview());
      act(() =>
        result.current.onSignFinish(
          failSwapReview(
            new SwapBlockedError("quote_unavailable", undefined, { fromQuoteRequest: true }),
          ),
        ),
      );

      expect(result.current.request.liveSwapQuote?.attemptBlockReason).toBeUndefined();
      expect(refreshLiveQuote).toHaveBeenCalledTimes(1);
    });
  });

  describe("token approval", () => {
    it("should open the approval sheet instead of signing when the quote offers an approval", () => {
      offerApproval({ approvalOffered: true });
      const { result } = renderViewModel(swapEthUsdc);

      act(() => result.current.request.onReview());

      expect(openApprovalSheet).toHaveBeenCalledTimes(1);
      expect(result.current.signDrawer).toBeNull();
      expect(track).toHaveBeenCalled();
    });

    it("should hand the request why no approval is offered", () => {
      watchLiveQuote(ANSWERED);
      offerApproval({ unofferedApproval: { reason: "allowance_left" } });
      const { result } = renderViewModel(swapEthUsdc);

      expect(result.current.request.liveSwapQuote).toMatchObject({
        approvalOffered: false,
        unofferedApproval: { reason: "allowance_left" },
      });
    });

    it("should review the swap once the approval sheet asks for it", () => {
      const { result } = renderViewModel(swapEthUsdc);
      const { onReviewSwap } = jest.mocked(useAgentIntentSwapApproval).mock.lastCall![0];

      act(() => onReviewSwap());

      expect(result.current.signDrawer).toEqual({
        target: TARGET,
        swap: swapEthUsdc.intent,
        isOpen: true,
      });
    });

    it("should refresh the live quote once an approval is sent", () => {
      renderViewModel(swapEthUsdc);
      const { onSent } = jest.mocked(useAgentIntentSwapApproval).mock.lastCall![0];

      onSent();

      expect(refreshLiveQuote).toHaveBeenCalledTimes(1);
    });

    it("should ask for a quote every 5 seconds while an approval waits for its confirmation", () => {
      offerApproval({ isAwaitingConfirmation: true });
      renderViewModel(swapEthUsdc);

      expect(useAgentIntentLiveSwapQuote).toHaveBeenLastCalledWith(
        swapEthUsdc.intent,
        TARGET.account,
        5_000,
      );
    });

    it("should give the screen the approval sheet", () => {
      const { result } = renderViewModel(swapEthUsdc);

      expect(result.current.approvalSheet).toBe(APPROVAL_SHEET);
    });
  });
});
