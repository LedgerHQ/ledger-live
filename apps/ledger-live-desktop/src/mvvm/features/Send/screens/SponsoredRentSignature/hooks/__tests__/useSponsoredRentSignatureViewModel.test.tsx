import { renderHook, act } from "tests/testSetup";
import logger from "~/renderer/logger";
import { openURL } from "~/renderer/linking";
import {
  useSponsoredRentSignatureViewModel,
  type SponsoredRentSignatureResult,
} from "../useSponsoredRentSignatureViewModel";

const mockAccount = { id: "acc_tron", type: "Account", currency: { id: "tron" } };

jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));
const TERMS_URL = "https://provider.example/terms";
let mockTermsUrl: string | null;

const mockClose = jest.fn();
jest.mock("../../../../context/SendFlowContext", () => ({
  useSendFlowData: () => ({
    state: { account: { account: mockAccount, parentAccount: null } },
  }),
  useSendFlowActions: () => ({ close: mockClose }),
}));

const mockCraftRent = jest.fn((_approvedOffer: unknown) => Promise.resolve());
const mockStartRentPayment = jest.fn(() => Promise.resolve());
const mockActions = {
  craftRent: mockCraftRent,
  startRentPayment: mockStartRentPayment,
  onTransferSuccess: jest.fn(),
  onTransferError: jest.fn(),
  retry: jest.fn(),
  reset: jest.fn(),
};

let mockSponsoredState: {
  phase: string;
  order: { orderId: string; transaction: unknown; payCoinCode: string; payCoinAmt: string } | null;
  toSign: string | null;
  paymentTxId: string | null;
  failureKind: string | null;
  failureError: Error | null;
  reviewedOffer: typeof APPROVED_OFFER | null;
};

const APPROVED_OFFER = { feeOptionId: "tronify-trx", rent: 2_000_000n };
let mockIntentPending: boolean;

jest.mock("../../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: () => ({
    state: mockSponsoredState,
    actions: mockActions,
    providerName: "Provider",
    providerTermsUrl: mockTermsUrl,
    intentPending: mockIntentPending,
  }),
}));

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  useRawTransactionAction: () => ({ fakeAction: true }),
}));

const rawDataHex = "0a02abcd";
const orderTransaction = {
  visible: true,
  txID: "tx-a-id",
  raw_data: {},
  raw_data_hex: rawDataHex,
};

function makeOrder() {
  return {
    orderId: "order-1",
    transaction: orderTransaction,
    payCoinCode: "USDT",
    payCoinAmt: "1.5",
  };
}

describe("useSponsoredRentSignatureViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(logger, "critical").mockImplementation(() => {});
    mockSponsoredState = {
      phase: "RENT_SIGNING",
      order: null,
      toSign: null,
      paymentTxId: null,
      failureKind: null,
      failureError: null,
      reviewedOffer: APPROVED_OFFER,
    };
    mockIntentPending = false;
    mockTermsUrl = TERMS_URL;
  });

  it("opens the provider's terms, which signing the rent payment accepts", () => {
    const { result } = renderHook(() => useSponsoredRentSignatureViewModel());

    expect(result.current.termsUrl).toBe(TERMS_URL);
    expect(result.current.providerName).toBe("Provider");
    result.current.onOpenTerms();
    expect(openURL).toHaveBeenCalledWith(TERMS_URL);
  });

  it("has no terms to open without a provider", () => {
    mockTermsUrl = null;
    const { result } = renderHook(() => useSponsoredRentSignatureViewModel());

    expect(result.current.termsUrl).toBeNull();
    result.current.onOpenTerms();
    expect(openURL).not.toHaveBeenCalled();
  });

  it("crafts the order on entry exactly once when phase is RENT_SIGNING and there is no order yet", () => {
    renderHook(() => useSponsoredRentSignatureViewModel());

    expect(mockCraftRent).toHaveBeenCalledTimes(1);
  });

  it("binds the order to the offer approved on Review", () => {
    renderHook(() => useSponsoredRentSignatureViewModel());

    expect(mockCraftRent).toHaveBeenCalledWith(APPROVED_OFFER);
  });

  it("crafts the order on entry exactly once when phase is IDLE and there is no order yet (AMOUNT navigated in without craftRent)", () => {
    mockSponsoredState.phase = "IDLE";

    renderHook(() => useSponsoredRentSignatureViewModel());

    expect(mockCraftRent).toHaveBeenCalledTimes(1);
  });

  it("waits for the transfer to be rebuilt before crafting", () => {
    mockSponsoredState.phase = "IDLE";
    mockIntentPending = true;
    const { rerender } = renderHook(() => useSponsoredRentSignatureViewModel());
    expect(mockCraftRent).not.toHaveBeenCalled();

    mockIntentPending = false;
    rerender();

    expect(mockCraftRent).toHaveBeenCalledWith(APPROVED_OFFER);
  });

  it("does not craft while an order is already present", () => {
    mockSponsoredState.order = makeOrder();

    renderHook(() => useSponsoredRentSignatureViewModel());

    expect(mockCraftRent).not.toHaveBeenCalled();
  });

  it("hands the raw combined device signature to startRentPayment (family seam rebuilds the payload)", () => {
    mockSponsoredState.order = makeOrder();
    mockSponsoredState.toSign = rawDataHex;
    mockSponsoredState.paymentTxId = "tx-a-id";
    const { result } = renderHook(() => useSponsoredRentSignatureViewModel());

    const combinedSignature = "0008" + rawDataHex + "SIGHEX";
    act(() => {
      result.current.onResult({
        signedOperation: { signature: combinedSignature },
        device: {},
      } as unknown as SponsoredRentSignatureResult);
    });

    expect(mockStartRentPayment).toHaveBeenCalledTimes(1);
    expect(mockStartRentPayment).toHaveBeenCalledWith(combinedSignature, "tx-a-id");
  });

  it("surfaces a device status error for a retry and never starts the rent payment", () => {
    mockSponsoredState.order = makeOrder();
    mockSponsoredState.toSign = rawDataHex;
    mockSponsoredState.paymentTxId = "tx-a-id";
    const { result } = renderHook(() => useSponsoredRentSignatureViewModel());

    const incorrectData = Object.assign(new Error("incorrect data"), {
      name: "TransportStatusError",
      statusCode: 0x6a80,
    });

    act(() => {
      result.current.onResult({ transactionSignError: incorrectData });
    });

    expect(result.current.signError).toBe(incorrectData);
    expect(mockStartRentPayment).not.toHaveBeenCalled();
  });

  it("surfaces any other sign error for a retry (no rent payment)", () => {
    mockSponsoredState.order = makeOrder();
    const { result } = renderHook(() => useSponsoredRentSignatureViewModel());

    const refusedOnDevice = Object.assign(new Error("refused"), {
      name: "TransactionRefusedOnDevice",
    });

    act(() => {
      result.current.onResult({ transactionSignError: refusedOnDevice });
    });

    expect(result.current.signError).toBe(refusedOnDevice);
    expect(mockStartRentPayment).not.toHaveBeenCalled();

    act(() => {
      result.current.onRetrySign();
    });

    expect(result.current.signError).toBeNull();
  });

  it("offers a Cancel next to Retry that closes the flow", () => {
    mockSponsoredState.order = makeOrder();
    const { result } = renderHook(() => useSponsoredRentSignatureViewModel());

    act(() => {
      result.current.onResult({
        transactionSignError: Object.assign(new Error("refused"), {
          name: "TransactionRefusedOnDevice",
        }),
      });
    });
    result.current.onCancel();

    expect(result.current.cancelLabel).toBe("Cancel");
    expect(mockClose).toHaveBeenCalledTimes(1);
    expect(mockActions.retry).not.toHaveBeenCalled();
  });

  it("does not report a refusal on the device to the logger", () => {
    mockSponsoredState.order = makeOrder();
    const { result } = renderHook(() => useSponsoredRentSignatureViewModel());

    act(() => {
      result.current.onResult({
        transactionSignError: Object.assign(new Error("refused"), {
          name: "TransactionRefusedOnDevice",
        }),
      });
    });

    expect(logger.critical).not.toHaveBeenCalled();
  });

  it("reports an unexpected sign error to the logger and still offers a retry", () => {
    mockSponsoredState.order = makeOrder();
    const { result } = renderHook(() => useSponsoredRentSignatureViewModel());
    const deviceError = Object.assign(new Error("device locked"), { name: "LockedDeviceError" });

    act(() => {
      result.current.onResult({ transactionSignError: deviceError });
    });

    expect(logger.critical).toHaveBeenCalledWith(deviceError);
    expect(result.current.signError).toBe(deviceError);
  });

  it("starts the rent payment once per order, and again for a re-crafted order", () => {
    mockSponsoredState.order = makeOrder();
    mockSponsoredState.toSign = rawDataHex;
    mockSponsoredState.paymentTxId = "tx-a-id";
    const { result, rerender } = renderHook(() => useSponsoredRentSignatureViewModel());
    const signed = {
      signedOperation: { signature: "0008" + rawDataHex + "SIGHEX" },
      device: {},
    } as unknown as SponsoredRentSignatureResult;

    act(() => {
      result.current.onResult(signed);
    });
    act(() => {
      result.current.onResult(signed);
    });
    expect(mockStartRentPayment).toHaveBeenCalledTimes(1);

    mockSponsoredState.order = makeOrder();
    rerender();
    act(() => {
      result.current.onResult(signed);
    });
    expect(mockStartRentPayment).toHaveBeenCalledTimes(2);
  });
});
