import { useNavigation, useRoute } from "@react-navigation/native";
import { act, renderHook } from "@tests/test-renderer";
import BigNumber from "bignumber.js";
import { of } from "rxjs";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { useBroadcast } from "@ledgerhq/live-common/hooks/useBroadcast";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import {
  shouldRestartFlow,
  useSignWithDevice,
  useSignedTxHandler,
  useTransactionChangeFromNavigation,
} from "./screenTransactionHooks";

const mockDispatch = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useRoute: jest.fn(),
  useNavigation: jest.fn(),
}));

jest.mock("~/context/hooks", () => ({
  ...jest.requireActual("~/context/hooks"),
  useDispatch: () => mockDispatch,
}));

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/hooks/useBroadcast", () => ({
  useBroadcast: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/transaction/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/transaction/index"),
  formatTransaction: jest.fn(() => "transaction"),
}));

const mockUseRoute = jest.mocked(useRoute);
const mockUseNavigation = jest.mocked(useNavigation);
const transaction = { family: "generic", memo: "123" } as unknown as Transaction;

const routeWith = (params: { transaction?: Transaction }) =>
  mockUseRoute.mockReturnValue({
    key: "amount-key",
    name: "SendAmountCoin",
    params,
  } as never);

describe("shouldRestartFlow", () => {
  it.each(["InvalidTransactionError", "SolanaTxBlockhashExpired"])(
    "restarts the flow on %s",
    name => {
      expect(shouldRestartFlow(Object.assign(new Error(), { name }))).toBe(true);
    },
  );

  it("does not restart the flow on another broadcast error", () => {
    expect(shouldRestartFlow(Object.assign(new Error(), { name: "NetworkDown" }))).toBe(false);
  });
});

describe("useTransactionChangeFromNavigation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("adopts a transaction already present in the route params on mount", () => {
    const setTransaction = jest.fn();
    routeWith({ transaction });

    renderHook(() => useTransactionChangeFromNavigation(setTransaction));

    expect(setTransaction).toHaveBeenCalledTimes(1);
    expect(setTransaction).toHaveBeenCalledWith(transaction);
  });

  it("ignores route params carrying no transaction", () => {
    const setTransaction = jest.fn();
    routeWith({});

    renderHook(() => useTransactionChangeFromNavigation(setTransaction));

    expect(setTransaction).not.toHaveBeenCalled();
  });

  it("ignores an unchanged transaction when the setter identity changes", () => {
    const firstSetter = jest.fn();
    const secondSetter = jest.fn();
    routeWith({ transaction });

    let setTransaction = firstSetter;
    const { rerender } = renderHook(() => useTransactionChangeFromNavigation(setTransaction));
    setTransaction = secondSetter;
    rerender({});

    expect(firstSetter).toHaveBeenCalledTimes(1);
    expect(secondSetter).not.toHaveBeenCalled();
  });

  it("adopts a transaction mirrored onto the params after mount", () => {
    const setTransaction = jest.fn();
    routeWith({ transaction });
    const { rerender } = renderHook(() => useTransactionChangeFromNavigation(setTransaction));

    const editedTransaction = { ...transaction, memo: "456" } as Transaction;
    routeWith({ transaction: editedTransaction });
    rerender({});

    expect(setTransaction).toHaveBeenCalledTimes(2);
    expect(setTransaction).toHaveBeenLastCalledWith(editedTransaction);
  });
});

describe("deferred pending operation write after a successful broadcast", () => {
  const account = genAccount("bitcoin-1", { currency: getCryptoCurrencyById("bitcoin") });
  const operation: Operation = {
    id: "broadcast-operation",
    hash: "broadcast-hash",
    accountId: account.id,
    type: "OUT",
    value: new BigNumber(1),
    fee: new BigNumber(0),
    blockHash: null,
    blockHeight: null,
    senders: [],
    recipients: [],
    date: new Date(0),
    extra: {},
  };
  const signedOperation = { operation, signature: "signature" } as unknown as SignedOperation;
  const navigation = { replace: jest.fn(), setOptions: jest.fn() };

  const renderSignWithDevice = (updateAccountWithUpdater: jest.Mock) => {
    mockUseRoute.mockReturnValue({
      key: "summary-key",
      name: "SendSummary",
      params: { transaction, deviceId: "device-id" },
    } as never);
    jest.mocked(useAccountBridge).mockReturnValue({
      signOperation: () => of({ type: "signed", signedOperation }),
      broadcast: () => Promise.resolve(operation),
    } as never);

    return renderHook(() =>
      useSignWithDevice({
        account,
        parentAccount: null,
        updateAccountWithUpdater,
        context: "Send",
      }),
    );
  };

  const renderSignedTxHandler = () => {
    mockUseRoute.mockReturnValue({
      key: "connect-device-key",
      name: "SendConnectDevice",
      params: {},
    } as never);
    jest.mocked(useBroadcast).mockReturnValue(() => Promise.resolve(operation));

    return renderHook(() => useSignedTxHandler({ account, parentAccount: null, transaction }));
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    mockUseNavigation.mockReturnValue(navigation as never);
  });

  describe("useSignWithDevice", () => {
    it("does not write the pending operation synchronously after navigating to the validation success screen", async () => {
      const updateAccountWithUpdater = jest.fn();

      renderSignWithDevice(updateAccountWithUpdater);
      await act(async () => {});

      expect(navigation.replace).toHaveBeenCalledWith(
        "SendValidationSuccess",
        expect.objectContaining({ result: operation }),
      );
      expect(updateAccountWithUpdater).not.toHaveBeenCalled();
    });

    it("writes the broadcast operation as pending once the idle callback runs", async () => {
      const updateAccountWithUpdater = jest.fn();

      renderSignWithDevice(updateAccountWithUpdater);
      await act(async () => {});
      act(() => {
        jest.runOnlyPendingTimers();
      });

      expect(updateAccountWithUpdater).toHaveBeenCalledTimes(1);
      expect(updateAccountWithUpdater).toHaveBeenCalledWith(account.id, expect.any(Function));
      const updater = updateAccountWithUpdater.mock.calls[0][1];
      expect(updater(account).pendingOperations).toContainEqual(operation);
    });
  });

  describe("useSignedTxHandler", () => {
    it("does not dispatch the pending operation synchronously after navigating to the validation success screen", async () => {
      const { result } = renderSignedTxHandler();

      await act(async () => {
        await result.current({ signedOperation });
      });

      expect(navigation.replace).toHaveBeenCalledWith(
        "SendValidationSuccess",
        expect.objectContaining({ result: operation }),
      );
      expect(mockDispatch).not.toHaveBeenCalled();
    });

    it("dispatches the broadcast operation as pending once the idle callback runs", async () => {
      const { result } = renderSignedTxHandler();

      await act(async () => {
        await result.current({ signedOperation });
      });
      act(() => {
        jest.runOnlyPendingTimers();
      });

      expect(mockDispatch).toHaveBeenCalledTimes(1);
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({ accountId: account.id }),
        }),
      );
      const { updater } = mockDispatch.mock.calls[0][0].payload;
      expect(updater(account).pendingOperations).toContainEqual(operation);
    });
  });
});
