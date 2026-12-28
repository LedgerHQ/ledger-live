import { act, renderHook } from "@testing-library/react-native";
import { track } from "@shared/analytics";
import { useAmountScreen } from "../useAmountScreen";

const mockStartSigning = jest.fn();
const mockSetAmountFocused = jest.fn();
const mockApproveOffer = jest.fn();
const APPROVED_OFFER = { feeOptionId: "tronify-trx" };
let mockReviewReady: boolean;
let mockSponsoredPick: {
  sponsoredSelected: boolean;
  sponsoredCommitted: boolean;
  committedOffer: { state: string; quotedAt: number | null } | null;
};
const NOW = 1_000_000;

jest.mock("@react-navigation/native", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    useNavigation: () => ({ navigate: jest.fn() }),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});
jest.mock("@shared/analytics", () => ({
  trackPage: jest.fn(),
  track: jest.fn(),
}));
jest.mock("../../../../context/SendFlowContext", () => ({
  useSendFlowData: () => ({
    state: { account: {}, transaction: {} },
    uiConfig: null,
    source: undefined,
  }),
  useSendFlowActions: () => ({ transaction: null, close: jest.fn() }),
}));
jest.mock("../../../../context/SendSignatureContext", () => ({
  useSendSignature: () => ({ startSigning: mockStartSigning }),
}));
jest.mock("../../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: () => ({
    reviewReady: mockReviewReady,
    setAmountFocused: mockSetAmountFocused,
    approvedOffer: APPROVED_OFFER,
    actions: { approveOffer: mockApproveOffer },
    ...mockSponsoredPick,
  }),
}));
jest.mock("../../../../context/SendFlowTrackingContext", () => ({
  useSendFlowTracking: () => ({ recipientType: "address" }),
}));
jest.mock("../../../../hooks/useSendFlowTrackingProperties", () => ({
  useSendFlowTrackingProperties: () => ({}),
}));
jest.mock("@ledgerhq/live-common/flows/send/amount/SendAmountDisplayModeContext", () => ({
  useSendAmountDisplayMode: () => ({ displayMode: "crypto" }),
}));

describe("useAmountScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSponsoredPick = {
      sponsoredSelected: false,
      sponsoredCommitted: false,
      committedOffer: null,
    };
  });

  it("starts signing on Review", () => {
    mockReviewReady = true;
    const { result } = renderHook(() => useAmountScreen());

    act(() => result.current.onReview());

    expect(mockStartSigning).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ button: "review" }),
    );
  });

  it("ignores Review, untracked, until the sponsored pick is ready", () => {
    mockReviewReady = false;
    const { result } = renderHook(() => useAmountScreen());

    act(() => result.current.onReview());

    expect(mockStartSigning).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it("should report the screen's focus to the sponsored send when it mounts and unmounts", () => {
    mockReviewReady = true;
    const { unmount } = renderHook(() => useAmountScreen());
    expect(mockSetAmountFocused).toHaveBeenLastCalledWith(true);

    unmount();

    expect(mockSetAmountFocused).toHaveBeenLastCalledWith(false);
  });

  describe("with a sponsored option picked", () => {
    beforeEach(() => {
      jest.useFakeTimers({ now: NOW });
      mockReviewReady = true;
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it.each([
      ["its quote is live", { state: "live", quotedAt: NOW }, false, 1, 1],
      [
        "its quote expired since the last render",
        { state: "live", quotedAt: NOW - 60_000 },
        false,
        0,
        0,
      ],
      ["its rent is already paid, whatever the offer", null, true, 1, 0],
    ])(
      "signs on Review only while %s, approving an offer only for a new rent",
      (_, committedOffer, sponsoredCommitted, signings, approvals) => {
        mockSponsoredPick = { sponsoredSelected: true, sponsoredCommitted, committedOffer };
        const { result } = renderHook(() => useAmountScreen());

        act(() => result.current.onReview());

        expect(mockStartSigning).toHaveBeenCalledTimes(signings);
        expect(mockApproveOffer.mock.calls).toEqual(Array(approvals).fill([APPROVED_OFFER]));
      },
    );
  });
});
