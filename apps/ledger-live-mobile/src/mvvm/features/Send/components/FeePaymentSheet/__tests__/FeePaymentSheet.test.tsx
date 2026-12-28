import React from "react";
import { act, fireEvent, render, screen } from "@tests/test-renderer";
import BigNumber from "bignumber.js";
import { FeePaymentSheet } from "..";

type SheetProps = Readonly<{
  children: React.ReactNode;
  onClose?: () => void;
  onDismiss?: () => void;
}>;
const mockSheet: { props: SheetProps | null } = { props: null };

// Like gorhom's portal, the sheet hands its content to a host outside the tree that renders it.
jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const RN = jest.requireActual<typeof import("react-native")>("react-native");
  return {
    ...jest.requireActual("@ledgerhq/lumen-ui-rnative"),
    BottomSheet: (props: SheetProps) => {
      mockSheet.props = props;
      return null;
    },
    BottomSheetScrollView: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    BottomSheetHeader: ({ title }: { title: string }) => <RN.Text>{title}</RN.Text>,
  };
});
// Throws outside its provider, like the real context.
jest.mock("../../../context/SponsoredSendContext", () => {
  const { createContext, useContext } = jest.requireActual<typeof import("react")>("react");
  const MockSponsoredSendContext = createContext<unknown>(null);
  return {
    MockSponsoredSendContext,
    useSponsoredSend: () => {
      const value = useContext(MockSponsoredSendContext);
      if (!value) throw new Error("useSponsoredSend must be used within a SponsoredSendProvider");
      return value;
    },
  };
});
jest.mock("../../../context/SendFlowContext", () => ({
  useSendFlowData: () => ({ state: { transaction: { transaction: null } } }),
}));
jest.mock("../../../context/SendFlowTrackingContext", () => ({
  useSendFlowTracking: () => ({ flowSessionId: "session-1" }),
}));
jest.mock("../../../hooks/useSendFlowTrackingProperties", () => ({
  useSendFlowTrackingProperties: () => ({}),
}));
jest.mock("LLM/hooks/useLocalizedUrls", () => ({
  useLocalizedUrl: () => "https://support.ledger.com/",
}));

const { MockSponsoredSendContext } = jest.requireMock<{
  MockSponsoredSendContext: React.Context<unknown>;
}>("../../../context/SponsoredSendContext");

const selectOption = jest.fn();
const onClosed = jest.fn();
const sheetRef = { current: { present: jest.fn(), dismiss: jest.fn() } };

const USDT_FEE_ASSET = {
  type: "trc20",
  assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  unit: { name: "Tether USD", code: "USDT", magnitude: 6 },
};
const sponsoredSend = {
  mainAccount: { currency: { ticker: "TRX" } },
  shortfalls: {},
  selectedFeeOptionId: "standard",
  providerName: "Tronify",
  offers: [
    {
      id: "tronify",
      feeAsset: USDT_FEE_ASSET,
      quote: {
        feeAsset: USDT_FEE_ASSET,
        value: 3_200_000n,
        originalValue: 6_430_000n,
        networkFees: { rentPayment: 0n, transfer: 0n },
      },
      quotedAt: Date.now(),
      state: "live",
      feeTokenAccount: {
        id: "usdt",
        type: "TokenAccount",
        spendableBalance: new BigNumber(10_000_000),
        pendingOperations: [],
      },
    },
  ],
  feeOptionAmounts: null,
  selectOption,
};

function renderSheet() {
  render(
    <MockSponsoredSendContext.Provider value={sponsoredSend}>
      <FeePaymentSheet sheetRef={sheetRef as never} onClosed={onClosed} />
    </MockSponsoredSendContext.Provider>,
  );
  // Mounted on its own, as the portal host does.
  return render(<>{mockSheet.props?.children}</>);
}

describe("FeePaymentSheet", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSheet.props = null;
  });

  it("renders its content outside the send-flow providers, where the portal mounts it", () => {
    renderSheet();

    expect(screen.getByTestId("send-fee-payment-option-tronify")).toBeOnTheScreen();
    expect(screen.getByTestId("send-fee-payment-option-standard")).toBeSelected();
  });

  it("applies the pick and closes once it is confirmed", () => {
    const { rerender } = renderSheet();
    fireEvent.press(screen.getByTestId("send-fee-payment-option-tronify"));
    rerender(<>{mockSheet.props?.children}</>);

    fireEvent.press(screen.getByTestId("send-fee-payment-confirm"));

    expect(selectOption).toHaveBeenCalledWith("tronify");
    expect(sheetRef.current.dismiss).toHaveBeenCalledTimes(1);
  });

  it("drops an unconfirmed pick, and tells its host, when it is dismissed", () => {
    const { rerender } = renderSheet();
    fireEvent.press(screen.getByTestId("send-fee-payment-option-tronify"));
    rerender(<>{mockSheet.props?.children}</>);
    expect(screen.getByTestId("send-fee-payment-option-tronify")).toBeSelected();

    act(() => mockSheet.props?.onDismiss?.());
    rerender(<>{mockSheet.props?.children}</>);

    expect(screen.getByTestId("send-fee-payment-option-standard")).toBeSelected();
    expect(selectOption).not.toHaveBeenCalled();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  it("keeps an unconfirmed pick while a tooltip minimizes it", () => {
    const { rerender } = renderSheet();
    fireEvent.press(screen.getByTestId("send-fee-payment-option-tronify"));

    act(() => mockSheet.props?.onClose?.());
    rerender(<>{mockSheet.props?.children}</>);

    expect(screen.getByTestId("send-fee-payment-option-tronify")).toBeSelected();
    expect(onClosed).not.toHaveBeenCalled();
  });
});
