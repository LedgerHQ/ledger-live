import { renderHook, act } from "tests/testSetup";
import { SEND_FLOW_STEP } from "@ledgerhq/live-common/flows/send/types";
import { useAmountScreen } from "../useAmountScreen";

const mockGoToStep = jest.fn();
jest.mock("LLD/features/FlowWizard/FlowWizardContext", () => ({
  useFlowWizard: () => ({ navigation: { goToStep: mockGoToStep } }),
}));

jest.mock("../../../../context/SendFlowContext", () => ({
  useSendFlowData: () => ({
    state: {
      account: { account: null, parentAccount: null },
      transaction: { transaction: null, status: null },
    },
    uiConfig: null,
  }),
  useSendFlowActions: () => ({
    transaction: {},
    close: jest.fn(),
  }),
}));

jest.mock("../../../../context/SendFlowTrackingContext", () => ({
  useSendFlowTracking: () => ({ recipientType: null }),
}));

const mockApproveOffer = jest.fn();
const LIVE_OFFER = { id: "tronify-trx", state: "live", quotedAt: 0 };
const APPROVED_OFFER = { feeOptionId: "tronify-trx" };

let mockSponsoredSend: {
  sponsoredSelected: boolean;
  committedOffer: unknown;
  approvedOffer: unknown;
};
jest.mock("../../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: () => ({
    ...mockSponsoredSend,
    actions: { approveOffer: mockApproveOffer },
  }),
}));

describe("useAmountScreen onReview routing", () => {
  const NOW = 1_000_000;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function review() {
    const { result } = renderHook(() => useAmountScreen());
    act(() => {
      result.current.onReview();
    });
  }

  it("goes to SIGNATURE when the standard fee option is selected", () => {
    mockSponsoredSend = { sponsoredSelected: false, committedOffer: null, approvedOffer: null };

    review();

    expect(mockGoToStep).toHaveBeenCalledWith(SEND_FLOW_STEP.SIGNATURE);
    expect(mockApproveOffer).not.toHaveBeenCalled();
  });

  it("goes to SPONSORED_RENT_SIGNATURE with the offer approved at the press", () => {
    mockSponsoredSend = {
      sponsoredSelected: true,
      committedOffer: { ...LIVE_OFFER, quotedAt: NOW },
      approvedOffer: APPROVED_OFFER,
    };

    review();

    expect(mockApproveOffer).toHaveBeenCalledWith(APPROVED_OFFER);
    expect(mockGoToStep).toHaveBeenCalledWith(SEND_FLOW_STEP.SPONSORED_RENT_SIGNATURE);
  });

  // The transaction is still marked sponsored until the provider reverts the pick to standard.
  it.each([
    ["is withdrawn", { committedOffer: null, approvedOffer: null }],
    [
      "is not approved yet",
      { committedOffer: { ...LIVE_OFFER, quotedAt: NOW }, approvedOffer: null },
    ],
    [
      "is expired",
      {
        committedOffer: { ...LIVE_OFFER, state: "expired", quotedAt: NOW - 60_000 },
        approvedOffer: null,
      },
    ],
    [
      "expired since the approval was rendered",
      { committedOffer: { ...LIVE_OFFER, quotedAt: NOW - 60_000 }, approvedOffer: APPROVED_OFFER },
    ],
  ])("does not navigate while the committed offer %s", (_, offer) => {
    mockSponsoredSend = { sponsoredSelected: true, ...offer };

    review();

    expect(mockGoToStep).not.toHaveBeenCalled();
    expect(mockApproveOffer).not.toHaveBeenCalled();
  });
});
