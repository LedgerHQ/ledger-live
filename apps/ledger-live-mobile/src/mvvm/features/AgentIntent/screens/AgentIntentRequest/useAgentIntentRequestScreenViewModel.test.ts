import { Linking } from "react-native";
import { useGetAgentIntentQuery, useRejectAgentIntentMutation } from "@domain/api-agent-intent";
import type { AgentIntentRecord } from "@domain/entity-agent-intent";
import type {
  AgentIntentBroadcastOutcome,
  AgentIntentSignIntentResult,
} from "@features/platform-intent-agent-intent-sign";
import { DeviceFlowFailureType, type DeviceFlowFailure } from "@ledgerhq/live-dmk-shared";
import { track, trackPage } from "@shared/analytics";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import type { Account } from "@ledgerhq/types-live";
import { act, renderHook } from "@tests/test-renderer";
import { agentIntents } from "~/mocks/agentIntent/data";
import { useAgentIntentEstimatedFee } from "./useAgentIntentEstimatedFee";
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
jest.mock("./useAgentIntentEstimatedFee", () => ({ useAgentIntentEstimatedFee: jest.fn() }));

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

const rejectIntent = jest.fn();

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

    act(() => result.current.onSignFinish({ type: "refused", error: new UserRefusedOnDevice() }));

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

  it("should not track a cancel when the drawer closes after a refusal", () => {
    const { result } = renderViewModel(sendEth);
    act(() => result.current.request.onReview());

    act(() => result.current.onSignFinish({ type: "refused", error: new UserRefusedOnDevice() }));
    act(() => result.current.onSignCancel(null));

    expect(track).not.toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ button: "cancel" }),
    );
  });

  it("should track the cancel of a new review after a refusal", () => {
    const { result } = renderViewModel(sendEth);
    act(() => result.current.request.onReview());
    act(() => result.current.onSignFinish({ type: "refused", error: new UserRefusedOnDevice() }));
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
});
