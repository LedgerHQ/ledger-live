import React from "react";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { CompleteExchangeError } from "@ledgerhq/live-common/exchange/error";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { ExchangeSwap } from "@ledgerhq/live-common/exchange/swap/types";
import { act, render, screen, waitFor } from "tests/testSetup";
import { useDispatch } from "LLD/hooks/redux";
import { openSwapTransactionStatusDialog } from "LLD/features/SwapTransactionStatusDialog/swapTransactionStatusDialog";
import { useRedirectToSwapHistory } from "~/renderer/screens/exchange/Swap2/utils";
import Body, { type Data } from "./Body";
import type { BodyContentProps } from "./BodyContent";

jest.mock("LLD/hooks/redux", () => ({
  useDispatch: jest.fn(),
  useSelector: jest.fn(() => false),
}));
const mockBroadcast = jest.fn();
const mockAfterOperationSigned = jest.fn();
jest.mock("@ledgerhq/live-common/hooks/useBroadcast", () => ({
  useBroadcast: () => mockBroadcast,
}));
jest.mock("~/renderer/screens/exchange/Swap2/utils", () => ({
  useRedirectToSwapHistory: jest.fn(),
}));
jest.mock("LLD/features/SwapTransactionStatusDialog/swapTransactionStatusDialog", () => ({
  openSwapTransactionStatusDialog: jest.fn(payload => ({
    type: "swapTransactionStatusDialog/openSwapTransactionStatusDialog",
    payload,
  })),
}));
jest.mock("./BodyContent", () => ({
  BodyContent: ({
    onViewDetails,
    onError,
    onOperationSigned,
    error,
    isRetryPending,
  }: BodyContentProps) => (
    <>
      <button
        type="button"
        onClick={() => {
          onOperationSigned(mockSignedOperation);
          mockAfterOperationSigned();
        }}
      >
        Sign on device
      </button>
      <button type="button" onClick={() => onViewDetails("swap-1")}>
        View details
      </button>
      <button type="button" onClick={() => onError(mockSignatureError)}>
        Reject signature
      </button>
      {isRetryPending ? <p>Retry pending</p> : error && <p>{error.message}</p>}
    </>
  ),
}));

const mockSignatureError = new CompleteExchangeError(
  "CHECK_TRANSACTION_SIGNATURE",
  "signVerificationFail",
  "Signature verification failed",
);

const mockSignedOperation = { operation: { id: "op-1" }, signature: "signed" } as never;

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const mockedUseDispatch = jest.mocked(useDispatch);
const mockedUseRedirectToSwapHistory = jest.mocked(useRedirectToSwapHistory);

const buildData = (overrides: Partial<Data> = {}): Data => {
  const currency = getCryptoCurrencyById("bitcoin");
  const account = genAccount("bitcoin-swap-account", { currency });
  return {
    provider: "lifi",
    exchange: {
      fromAccount: account,
      fromParentAccount: undefined,
      fromCurrency: currency,
      toAccount: account,
      toParentAccount: undefined,
      toCurrency: currency,
    } as ExchangeSwap,
    transaction: {} as Transaction,
    binaryPayload: "binary-payload",
    signature: "signature",
    onResult: jest.fn(),
    onCancel: jest.fn(),
    exchangeType: ExchangeType.SWAP,
    swapId: "swap-1",
    magnitudeAwareRate: account.balance,
    refundAddress: "refund-address",
    payoutAddress: "payout-address",
    ...overrides,
  };
};

describe("CompleteExchange Body", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseDispatch.mockReturnValue(jest.fn());
    mockedUseRedirectToSwapHistory.mockReturnValue(jest.fn());
  });

  it("should close the exchange drawer and open the swap transaction status dialog", async () => {
    const dispatch = jest.fn();
    const onClose = jest.fn();
    const redirectToHistory = jest.fn();
    mockedUseDispatch.mockReturnValue(dispatch);
    mockedUseRedirectToSwapHistory.mockReturnValue(redirectToHistory);
    const { user } = render(<Body data={buildData()} onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "View details" }));

    expect(onClose).toHaveBeenCalledWith({ shouldRestoreFocusOnClose: false });
    await waitFor(() => {
      expect(redirectToHistory).toHaveBeenCalledWith({ swapId: "swap-1" });
      expect(dispatch).toHaveBeenCalledWith(
        openSwapTransactionStatusDialog({
          swapId: "swap-1",
          provider: "lifi",
        }),
      );
    });
  });

  it("should hide the signature error and cancel the attempt when the swap will be retried", async () => {
    const data = buildData({ willRetryOnSignatureError: true });
    const { user } = render(<Body data={data} />);

    await user.click(screen.getByRole("button", { name: "Reject signature" }));

    expect(screen.getByText("Retry pending")).toBeVisible();
    expect(screen.queryByText("Signature verification failed")).not.toBeInTheDocument();
    expect(data.onCancel).toHaveBeenCalledWith(mockSignatureError);
  });

  it("should display the signature error when no retry is left", async () => {
    const data = buildData({ willRetryOnSignatureError: false });
    const { user } = render(<Body data={data} />);

    await user.click(screen.getByRole("button", { name: "Reject signature" }));

    expect(screen.getByText("Signature verification failed")).toBeVisible();
    expect(screen.queryByText("Retry pending")).not.toBeInTheDocument();
    expect(data.onCancel).toHaveBeenCalledWith(mockSignatureError);
  });

  describe("LIVE-37521: broadcast outliving the drawer", () => {
    it("should claim the broadcast in the same call that delivers the signed transaction", async () => {
      mockBroadcast.mockReturnValue(new Promise(() => {}));
      const tryStartBroadcast = jest.fn(() => true);
      let claimsWhenSigned = 0;
      mockAfterOperationSigned.mockImplementation(() => {
        claimsWhenSigned = tryStartBroadcast.mock.calls.length;
      });
      const { user } = render(<Body data={buildData()} tryStartBroadcast={tryStartBroadcast} />);

      await user.click(screen.getByRole("button", { name: "Sign on device" }));

      expect(claimsWhenSigned).toBe(1);
      expect(mockBroadcast).toHaveBeenCalledWith(mockSignedOperation);
    });

    it("should not broadcast when the drawer already cancelled the exchange", async () => {
      const tryStartBroadcast = jest.fn(() => false);
      const { user } = render(<Body data={buildData()} tryStartBroadcast={tryStartBroadcast} />);

      await user.click(screen.getByRole("button", { name: "Sign on device" }));

      expect(tryStartBroadcast).toHaveBeenCalledTimes(1);
      expect(mockBroadcast).not.toHaveBeenCalled();
    });

    it("should not close another drawer when a legacy exchange broadcast succeeds after unmount", async () => {
      const pendingBroadcast = deferred<{ id: string }>();
      mockBroadcast.mockReturnValue(pendingBroadcast.promise);
      const onClose = jest.fn();
      const data = buildData({ swapId: undefined });
      const { user, unmount } = render(<Body data={data} onClose={onClose} />);

      await user.click(screen.getByRole("button", { name: "Sign on device" }));
      unmount();
      await act(async () => pendingBroadcast.resolve({ id: "op-1" }));

      expect(data.onResult).toHaveBeenCalledWith({ id: "op-1" });
      expect(onClose).not.toHaveBeenCalled();
    });

    it("should report the operation when the broadcast succeeds after the drawer was closed", async () => {
      const pendingBroadcast = deferred<{ id: string }>();
      mockBroadcast.mockReturnValue(pendingBroadcast.promise);
      const data = buildData();
      const { user, unmount } = render(<Body data={data} />);

      await user.click(screen.getByRole("button", { name: "Sign on device" }));
      unmount();
      await act(async () => pendingBroadcast.resolve({ id: "op-1" }));

      expect(data.onResult).toHaveBeenCalledWith({ id: "op-1" });
      expect(data.onCancel).not.toHaveBeenCalled();
    });

    it("should cancel the exchange when the broadcast fails after the drawer was closed", async () => {
      const pendingBroadcast = deferred<{ id: string }>();
      mockBroadcast.mockReturnValue(pendingBroadcast.promise);
      const broadcastError = new Error("broadcast failed");
      const data = buildData();
      const { user, unmount } = render(<Body data={data} />);

      await user.click(screen.getByRole("button", { name: "Sign on device" }));
      unmount();
      await act(async () => pendingBroadcast.reject(broadcastError));

      expect(data.onCancel).toHaveBeenCalledTimes(1);
      expect(data.onCancel).toHaveBeenCalledWith(broadcastError);
      expect(data.onResult).not.toHaveBeenCalled();
    });

    it("should cancel the exchange once when the broadcast fails while the drawer is open", async () => {
      const pendingBroadcast = deferred<{ id: string }>();
      mockBroadcast.mockReturnValue(pendingBroadcast.promise);
      const broadcastError = new Error("broadcast failed");
      const data = buildData();
      const { user } = render(<Body data={data} />);

      await user.click(screen.getByRole("button", { name: "Sign on device" }));
      await act(async () => pendingBroadcast.reject(broadcastError));

      expect(screen.getByText("broadcast failed")).toBeVisible();
      expect(data.onCancel).toHaveBeenCalledTimes(1);
      expect(data.onCancel).toHaveBeenCalledWith(broadcastError);
    });
  });
});
