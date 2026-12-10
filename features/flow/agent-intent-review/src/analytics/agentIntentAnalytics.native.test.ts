import { track } from "@shared/analytics";
import {
  mockAgentIntentRecord,
  mockEvmSendOperation,
  mockSwapOperation,
} from "@domain/entity-agent-intent/schema.mock";
import {
  AgentIntentCraftExpiredError,
  AgentIntentRequestError,
} from "@features/platform-intent-agent-intent-sign";
import {
  AGENT_INTENT_PAGE,
  getReviewTracking,
  trackIntentRejected,
  trackReviewClicked,
  trackSignCancelled,
  trackSignDeviceFailed,
  trackSignResult,
} from "./agentIntentAnalytics";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const sendEth = mockAgentIntentRecord({ intent: mockEvmSendOperation() });
const swapEthUsdc = mockAgentIntentRecord({ intent: mockSwapOperation() });
const APPROVAL = AGENT_INTENT_PAGE.approval;

beforeEach(() => jest.mocked(track).mockClear());

describe("getReviewTracking", () => {
  it("should name the send review page", () => {
    expect(getReviewTracking(sendEth)).toEqual({
      page: AGENT_INTENT_PAGE.reviewSend,
      properties: { intent: "send", intentStatus: sendEth.status },
    });
  });

  it("should name the swap review page", () => {
    expect(getReviewTracking(swapEthUsdc)?.page).toBe(AGENT_INTENT_PAGE.reviewSwap);
  });

  it("should not track an unknown intent type", () => {
    const unknown = { ...sendEth, intent: { type: "unknown", receivedType: "bridge" } } as const;

    expect(getReviewTracking(unknown)).toBeUndefined();
  });
});

describe("review events", () => {
  const review = getReviewTracking(sendEth)!;

  it("should track the review click", () => {
    trackReviewClicked(review);

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "review",
      intent: "send",
      page: AGENT_INTENT_PAGE.reviewSend,
    });
  });

  it("should track the rejection", () => {
    trackIntentRejected(review);

    expect(track).toHaveBeenCalledWith("intent_rejected", {
      intent: "send",
      page: AGENT_INTENT_PAGE.reviewSend,
    });
  });

  it("should track the device step cancel", () => {
    trackSignCancelled("send");

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "cancel",
      intent: "send",
      page: APPROVAL,
    });
  });
});

describe("trackSignDeviceFailed", () => {
  it.each(["device refused", "device"] as const)(
    "should track a device step that failed with %s as its source",
    errorSource => {
      trackSignDeviceFailed("send", errorSource);

      expect(jest.mocked(track).mock.calls).toEqual([
        ["intent_failed", { intent: "send", errorSource, page: APPROVAL }],
      ]);
    },
  );
});

describe("trackSignResult", () => {
  it("should track a signed and confirmed intent", () => {
    trackSignResult("send", { type: "submitted", outcome: "success" });

    expect(jest.mocked(track).mock.calls).toEqual([
      ["intent_signed", { intent: "send", page: APPROVAL }],
      ["intent_completed", { intent: "send", page: APPROVAL }],
    ]);
  });

  it("should only track the signature while the broadcast is pending", () => {
    trackSignResult("send", { type: "submitted", outcome: "pending" });

    expect(jest.mocked(track).mock.calls).toEqual([
      ["intent_signed", { intent: "send", page: APPROVAL }],
    ]);
  });

  it("should track a rejected broadcast as a broadcast failure", () => {
    trackSignResult("send", { type: "submitted", outcome: "failed" });

    expect(track).toHaveBeenLastCalledWith("intent_failed", {
      intent: "send",
      errorSource: "broadcast",
      page: APPROVAL,
    });
  });

  it.each([
    [
      "a refusal on the device",
      { type: "refused", error: new Error("UserRefusedOnDevice") },
      "device refused",
    ],
    [
      "an expired craft",
      { type: "failed", error: new AgentIntentCraftExpiredError(), stage: "sign" },
      "craft",
    ],
    [
      "a failed craft request",
      { type: "failed", error: new AgentIntentRequestError({ kind: "network" }), stage: "craft" },
      "craft",
    ],
    ["a device error", { type: "failed", error: new Error("boom"), stage: "sign" }, "device"],
    [
      "a failed submit request",
      {
        type: "failed",
        error: new AgentIntentRequestError({ kind: "http", status: 502 }),
        stage: "submit",
      },
      "broadcast",
    ],
  ] as const)("should track %s", (_, result, errorSource) => {
    trackSignResult("send", result);

    expect(jest.mocked(track).mock.calls).toEqual([
      ["intent_failed", { intent: "send", errorSource, page: APPROVAL }],
    ]);
  });
});
