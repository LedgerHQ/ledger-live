import React from "react";
import { EMPTY, lastValueFrom } from "rxjs";
import { act, render, renderHook, screen } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import {
  accountsSlice,
  discoveredAccountsRegistered,
  discoveredAccountsSlice,
  remoteAccountsAdded,
} from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { mockCryptoCurrency } from "@domain/entity-currency-crypto/schema.mock";
import { accountDataExtra } from "@domain/api-account-data";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { track, trackPage } from "@shared/analytics";
import { failOperation, setOperationSink } from "@shared/observability-operations";
import {
  addAccountCompletionLabels,
  addAccountFlowLabels,
  I18nWrapper,
} from "./__tests__/i18nWrapper";
import { ADD_ACCOUNT_OPERATION } from "./logic/addAccountOperation";
import type { AddAccountFlowProps } from "./AddAccount.types";
import { AddAccount } from "./AddAccount";
import { scanFixture } from "./scanFixture";
import { CompleteAccountsIntentView } from "./sessions/CompleteAccountsIntentView";
import { NEW_ADD_ACCOUNT_FLOW } from "./tracking/addAccountTracking";
import { TRACKING_NAMES } from "./tracking/trackingNames";
import { useAddAccountFlowViewModel } from "./useAddAccountFlowViewModel";

jest.mock("@shared/analytics", () => ({ track: jest.fn(), trackPage: jest.fn() }));

const mockOperation = {
  start: jest.fn(() => false),
  annotate: jest.fn(() => false),
  succeed: jest.fn(() => false),
  fail: jest.fn(() => false),
  isActive: jest.fn(() => false),
};

const mockUseOperation: { current: (name: string, options?: object) => unknown } = {
  current: () => mockOperation,
};

jest.mock("@shared/observability-operations-react", () => ({
  useOperation: (name: string, options?: object) => mockUseOperation.current(name, options),
}));

const mockDiscovery: { error: unknown } = { error: undefined };

jest.mock("@features/platform-account-discovery/descriptor", () => {
  const actual = jest.requireActual("@features/platform-account-discovery/descriptor");
  const { of, throwError } = jest.requireActual("rxjs");
  const { mockAddressAccountDescriptor: address } = jest.requireActual(
    "@domain/entity-account-descriptor/schema.mock",
  );
  const { mockCryptoCurrency: currency } = jest.requireActual(
    "@domain/entity-currency-crypto/schema.mock",
  );
  const { candidateOf } = jest.requireActual("@features/platform-account-discovery/testing");
  const { scanFixture: fixture } = jest.requireActual("./scanFixture");
  const account = {
    descriptor: address({ key: "ready" }),
    candidate: candidateOf(currency(), "native_segwit", 0),
    existence: { used: false },
  };
  fixture.account = account;
  return {
    ...actual,
    discoverAccounts: () =>
      mockDiscovery.error === undefined ? of(account) : throwError(() => mockDiscovery.error),
  };
});

function device(): DeviceConnectionResult {
  return {
    sessionId: "session",
    compatDeviceId: "device",
    compatDeviceName: "nano",
    compatDeviceWired: true,
  } as DeviceConnectionResult;
}

function renderFlow({
  onComplete = () => undefined,
  onCancel = () => undefined,
  onAlreadyEmpty,
  onCannotAdd,
  add = async () => undefined,
  needsCompletion = () => false,
  complete = () => () => {
    throw new Error("unused");
  },
  strict = false,
  readAccount,
  formatAccount,
  device,
  toDevice,
  continueVariant,
  ConnectedIntro,
  editAccountName,
}: {
  readonly editAccountName?: AddAccountFlowProps<undefined, "swap">["editAccountName"];
  readonly strict?: boolean;
  readonly readAccount?: AddAccountFlowProps<undefined, "swap">["readAccount"];
  readonly formatAccount?: AddAccountFlowProps<undefined, "swap">["formatAccount"];
  readonly device?: AddAccountFlowProps<undefined, "swap">["device"];
  readonly toDevice?: AddAccountFlowProps<undefined, "swap">["toDevice"];
  readonly onComplete?: AddAccountFlowProps<undefined, "swap">["onComplete"];
  readonly onCancel?: AddAccountFlowProps<undefined, "swap">["onCancel"];
  readonly onAlreadyEmpty?: AddAccountFlowProps<undefined, "swap">["onAlreadyEmpty"];
  readonly onCannotAdd?: AddAccountFlowProps<undefined, "swap">["onCannotAdd"];
  readonly add?: AddAccountFlowProps<undefined, "swap">["add"];
  readonly needsCompletion?: AddAccountFlowProps<undefined, "swap">["needsCompletion"];
  readonly complete?: AddAccountFlowProps<undefined, "swap">["complete"];
  readonly continueVariant?: AddAccountFlowProps<undefined, "swap">["continueVariant"];
  readonly ConnectedIntro?: AddAccountFlowProps<undefined, "swap">["ConnectedIntro"];
} = {}) {
  const store = configureStore({
    reducer: {
      accountEntries: accountsSlice.reducer,
      discoveredAccounts: discoveredAccountsSlice.reducer,
    },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        thunk: { extraArgument: accountDataExtra([]) },
      }),
  });
  const props: AddAccountFlowProps<undefined, "swap"> = {
    currency: mockCryptoCurrency(),
    sourceFlow: "swap",
    readAccount,
    formatAccount,
    device,
    toDevice,
    onComplete,
    onCancel,
    onAlreadyEmpty,
    onCannotAdd,
    derive: () => () => {
      throw new Error("unused");
    },
    complete,
    needsCompletion,
    add,
    Executor: () => null,
    buildSetupInput: async () => undefined,
    continueVariant,
    ConnectedIntro,
    editAccountName,
  };
  const rendered = renderHook(() => useAddAccountFlowViewModel(props), {
    wrapper: ({ children }) => {
      const provided = (
        <I18nWrapper>
          <Provider store={store}>{children}</Provider>
        </I18nWrapper>
      );
      return strict ? <React.StrictMode>{provided}</React.StrictMode> : provided;
    },
  });
  return { store, props, ...rendered };
}

function scannedAccount() {
  const account = scanFixture.account;
  if (!account) throw new Error("missing scanned account");
  return {
    account,
    item: {
      accountUUID: computeAccountUUID(account.descriptor),
      candidate: account.candidate,
      existence: account.existence,
    },
  };
}

const rowsOf = <Row,>(sections: readonly { readonly rows: readonly Row[] }[] | undefined) =>
  sections?.flatMap(section => section.rows) ?? [];

const reading = { address: "0xc5c0d8", balance: "150000000" };

function showFound(result: ReturnType<typeof renderFlow>["result"]) {
  const { item } = scannedAccount();
  act(() => {
    result.current.scan?.intent.input.startScan(device()).subscribe();
    result.current.scan?.intent.onJobStateChanged?.({
      type: "scanning",
      items: [item],
      stop: () => undefined,
    });
  });
  return item;
}

async function failScan(result: ReturnType<typeof renderFlow>["result"], error: Error) {
  mockDiscovery.error = error;
  await act(async () => {
    await lastValueFrom(result.current.scan?.intent.input.startScan(device()) ?? EMPTY).catch(
      () => undefined,
    );
    result.current.scan?.intent.onJobComplete?.();
  });
}

function startScan(result: ReturnType<typeof renderFlow>["result"], stop = jest.fn()) {
  act(() => {
    result.current.scan?.intent.input.startScan(device()).subscribe();
    result.current.scan?.intent.onJobStateChanged?.({ type: "scanning", items: [], stop });
  });
  return stop;
}

function emitScanResult(result: ReturnType<typeof renderFlow>["result"]) {
  const { item } = scannedAccount();
  act(() => {
    result.current.scan?.intent.onResult?.([item]);
    result.current.scan?.intent.onJobStateChanged?.({ type: "done", items: [] });
  });
  return item;
}

function publishScan(result: ReturnType<typeof renderFlow>["result"]) {
  act(() => {
    result.current.scan?.intent.input.startScan(device()).subscribe();
  });
  return emitScanResult(result);
}

describe("the add account flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDiscovery.error = undefined;
  });

  it("keeps Continue available when tracking does not start", () => {
    const { result } = renderFlow();
    publishScan(result);

    expect(result.current.view.visible).toBe(false);
    expect(mockOperation.isActive()).toBe(false);

    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });

    expect(result.current.view.canContinue).toBe(true);
    expect(mockOperation.start).toHaveBeenCalledTimes(1);
  });

  it("annotates the operation with the device of the scan connection", () => {
    const toDevice = () => ({ modelId: "nanoX", transport: "ble" as const });
    const { result } = renderFlow({ toDevice });

    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });

    expect(mockOperation.annotate).toHaveBeenCalledWith({
      device_model_id: "nanoX",
      transport: "ble",
    });
  });

  it("clears discovered accounts when the flow unmounts", () => {
    const { result, store, unmount } = renderFlow();
    const item = publishScan(result);

    expect(store.getState().discoveredAccounts[item.accountUUID]).toBeDefined();
    unmount();
    expect(store.getState().discoveredAccounts).toEqual({});
  });

  it("reports cancellation when the flow unmounts before the journey ends", async () => {
    const onCancel = jest.fn();
    const { result, unmount } = renderFlow({ onCancel });
    publishScan(result);

    unmount();
    await Promise.resolve();

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("does not report cancellation while React replays the effect", async () => {
    const onCancel = jest.fn();
    const { unmount } = renderFlow({ onCancel, strict: true });
    await Promise.resolve();

    expect(onCancel).not.toHaveBeenCalled();
    unmount();
    await Promise.resolve();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("reports cancellation once when the user leaves and the flow then unmounts", async () => {
    const onCancel = jest.fn();
    const { result, unmount } = renderFlow({ onCancel });
    publishScan(result);
    act(() => {
      result.current.scan?.onUserCancel();
    });

    unmount();
    await Promise.resolve();

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("reports completion once when the flow unmounts while the accounts are being added", async () => {
    const onCancel = jest.fn();
    const onComplete = jest.fn();
    const release: { current?: () => void } = {};
    const adding = new Promise<void>(resolve => {
      release.current = resolve;
    });
    const { result, unmount } = renderFlow({ add: () => adding, onCancel, onComplete });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
    act(() => {
      result.current.view.onContinue();
    });

    unmount();
    await Promise.resolve();
    expect(onCancel).not.toHaveBeenCalled();

    await act(async () => {
      release.current?.();
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("reports cancellation when the flow unmounts and the add then fails", async () => {
    const onCancel = jest.fn();
    const onComplete = jest.fn();
    const fail: { current?: (error: Error) => void } = {};
    const adding = new Promise<void>((_resolve, reject) => {
      fail.current = reject;
    });
    const { result, unmount } = renderFlow({ add: () => adding, onCancel, onComplete });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
    act(() => {
      result.current.view.onContinue();
    });

    unmount();
    await Promise.resolve();
    await act(async () => {
      fail.current?.(new Error("storage full"));
    });

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("leaves accounts registered after a successful add in place", async () => {
    const kept = mockAddressAccountDescriptor({ key: "kept" });
    const keptId = computeAccountUUID(kept);
    const release: { current?: () => void } = {};
    const adding = new Promise<void>(resolve => {
      release.current = resolve;
    });
    const { result, store, unmount } = renderFlow({
      add: () => adding,
      onComplete: () => {
        store.dispatch(discoveredAccountsRegistered([{ accountUUID: keptId, descriptor: kept }]));
      },
    });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });

    act(() => {
      result.current.view.onContinue();
    });
    await act(async () => {
      release.current?.();
    });
    unmount();

    expect(store.getState().discoveredAccounts[keptId]).toEqual(kept);
  });

  it("should show a renamed account and add it under that name", async () => {
    const add = jest.fn(async () => undefined);
    const onComplete = jest.fn();
    const editAccountName = jest.fn((_name: string, onRename: (name: string) => void) =>
      onRename("Savings"),
    );
    const { result } = renderFlow({ add, onComplete, editAccountName });
    const { accountUUID } = publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
    const defaultName = rowsOf(result.current.view.sections)[0]?.name;
    expect(defaultName).toBeDefined();

    act(() => result.current.view.onEditName?.(accountUUID));

    expect(editAccountName).toHaveBeenCalledWith(defaultName, expect.any(Function));
    expect(rowsOf(result.current.view.sections)[0]?.name).toBe("Savings");

    await act(async () => result.current.view.onContinue());

    const named = [expect.objectContaining({ name: "Savings" })];
    expect(add).toHaveBeenCalledWith(named);
    expect(onComplete).toHaveBeenCalledWith(named);
  });

  it("should not offer renaming without an editor", () => {
    const { result } = renderFlow();
    publishScan(result);

    expect(result.current.view.onEditName).toBeUndefined();
  });

  it("should keep the selection unchanged while the accounts are being added", () => {
    const release: { current?: () => void } = {};
    const adding = new Promise<void>(resolve => {
      release.current = resolve;
    });
    const { result } = renderFlow({ add: () => adding });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
    const accountUUID = rowsOf(result.current.view.sections)[0]?.accountUUID;
    if (!accountUUID) throw new Error("missing row");

    act(() => {
      result.current.view.onContinue();
    });
    act(() => {
      result.current.view.onToggle(accountUUID);
    });

    expect(rowsOf(result.current.view.sections)[0]?.selected).toBe(true);
    return act(async () => {
      release.current?.();
    });
  });

  it("should drop a discovery that arrives after the user leaves", () => {
    const onCancel = jest.fn();
    const { result, store } = renderFlow({ onCancel });
    const { account, item } = scannedAccount();
    const scan = result.current.scan;
    act(() => {
      scan?.intent.input.startScan(device()).subscribe();
    });
    expect(store.getState().discoveredAccounts[item.accountUUID]).toEqual(account.descriptor);

    act(() => {
      scan?.onUserCancel();
    });
    act(() => {
      scan?.intent.input.startScan(device()).subscribe();
    });

    expect(store.getState().discoveredAccounts).toEqual({});
    expect(result.current.scan).toBeNull();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("should pass the completion context and the source flow through to add", async () => {
    const add = jest.fn(async () => undefined);
    const onComplete = jest.fn();
    const { account } = scannedAccount();
    const context = { viewKey: "view-key-secret" };
    const { result } = renderFlow({
      add,
      onComplete,
      needsCompletion: () => true,
    });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });

    act(() => {
      result.current.view.onContinue();
    });

    expect(result.current.complete?.sourceFlow).toBe("swap");
    await act(async () => {
      result.current.complete?.intent.onResult?.([
        { source: account.descriptor, state: { type: "completed", context } },
      ]);
      result.current.complete?.intent.onJobComplete?.();
    });

    expect(add).toHaveBeenCalledWith([{ descriptor: account.descriptor, context }]);
    expect(onComplete).toHaveBeenCalledWith([{ descriptor: account.descriptor, context }]);
  });

  it("should start tracking again when React replays the effect", () => {
    const store = configureStore({
      reducer: {
        accountEntries: accountsSlice.reducer,
        discoveredAccounts: discoveredAccountsSlice.reducer,
      },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware({
          thunk: { extraArgument: accountDataExtra([]) },
        }),
    });
    const props: AddAccountFlowProps<undefined, "swap"> = {
      currency: mockCryptoCurrency(),
      sourceFlow: "swap",
      onComplete: () => undefined,
      onCancel: () => undefined,
      derive: () => () => {
        throw new Error("unused");
      },
      complete: () => () => {
        throw new Error("unused");
      },
      needsCompletion: () => false,
      add: async () => undefined,
      Executor: () => null,
      buildSetupInput: async () => undefined,
    };

    const { unmount } = render(
      <React.StrictMode>
        <I18nWrapper>
          <Provider store={store}>
            <AddAccount {...props} />
          </Provider>
        </I18nWrapper>
      </React.StrictMode>,
    );

    expect(mockOperation.start.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(mockOperation.start).toHaveBeenLastCalledWith(
      expect.objectContaining({ attempt: 1, source: "swap", context: "swap" }),
    );
    unmount();
  });

  it("should show the scan failure and stop the attempt", async () => {
    const { result } = renderFlow();
    await failScan(result, new Error("boom"));

    expect(result.current.view.notice).toBe(addAccountFlowLabels.scanFailed);
    expect(result.current.view.canContinue).toBe(false);
    expect(mockOperation.fail).toHaveBeenCalled();
  });

  it("should succeed when the asset is restricted in the region", async () => {
    const { result } = renderFlow();
    await failScan(
      result,
      Object.assign(new Error("blocked"), { name: "CurrencyRegionRestrictedError" }),
    );

    expect(result.current.view.notice).toBe(addAccountFlowLabels.regionRestricted);
    expect(mockOperation.succeed).toHaveBeenCalledWith({ outcome: "region_restricted" });
  });

  it("should fail the setup when the session cannot start", () => {
    const { result } = renderFlow();
    act(() => {
      result.current.scan?.onSetupFailed();
    });

    expect(result.current.view.notice).toBe(addAccountFlowLabels.scanFailed);
    expect(result.current.scan).toBeNull();
    expect(mockOperation.fail).toHaveBeenCalled();
  });

  it("should keep the attempt open when one account fails completion", async () => {
    const { account } = scannedAccount();
    const { result } = renderFlow({ needsCompletion: () => true });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
    act(() => {
      result.current.view.onContinue();
    });

    await act(async () => {
      result.current.complete?.intent.onResult?.([
        {
          source: account.descriptor,
          state: { type: "failed", error: new Error("wrong seed") },
        },
      ]);
      result.current.complete?.intent.onJobComplete?.();
    });

    expect(result.current.view.notice).toBe(addAccountFlowLabels.completionFailed);
    expect(result.current.view.canContinue).toBe(true);
  });

  it("should let the user confirm again after the completion job fails", async () => {
    const { result } = renderFlow({ needsCompletion: () => true });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
    act(() => {
      result.current.view.onContinue();
    });

    await act(async () => {
      result.current.complete?.intent.onJobError?.(new Error("device error"));
    });

    expect(result.current.view.notice).toBe(addAccountFlowLabels.completionFailed);
    expect(result.current.view.canContinue).toBe(true);
    expect(mockOperation.fail).toHaveBeenCalled();
  });

  it("should keep the selection when the completion setup fails", () => {
    const { result } = renderFlow({ needsCompletion: () => true });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
    const selected = rowsOf(result.current.view.sections).map(row => row.selected);
    act(() => {
      result.current.view.onContinue();
    });

    act(() => {
      result.current.complete?.onSetupFailed();
    });

    expect(result.current.complete).toBeNull();
    expect(result.current.view.notice).toBe(addAccountFlowLabels.completionFailed);
    expect(rowsOf(result.current.view.sections).map(row => row.selected)).toEqual(selected);
    expect(mockOperation.fail).toHaveBeenCalled();
  });

  it("should return to selection when the user cancels completion", () => {
    const { result } = renderFlow({ needsCompletion: () => true });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
    act(() => {
      result.current.view.onContinue();
    });

    act(() => {
      result.current.complete?.onUserCancel();
    });

    expect(result.current.complete).toBeNull();
    expect(result.current.view.visible).toBe(true);
  });

  it("should update the found list while the scan is still running", () => {
    const { result } = renderFlow();
    const { item } = scannedAccount();
    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
      result.current.scan?.intent.onJobStateChanged?.({
        type: "scanning",
        items: [item],
        stop: () => undefined,
      });
    });

    expect(result.current.view.visible).toBe(false);
    expect(rowsOf(result.current.view.sections)).toHaveLength(1);
    expect(mockOperation.annotate).toHaveBeenCalledWith({ step: "scanning" });
    expect(mockOperation.annotate).toHaveBeenCalledWith({ accounts_scanned: 1 });
  });

  it("should show a found account at once without an account reader", () => {
    const { result } = renderFlow();
    showFound(result);

    expect(rowsOf(result.current.view.sections)).toHaveLength(1);
  });

  it("should hold a found account back until it is read", async () => {
    let settle: (value: typeof reading) => void = () => undefined;
    const readAccount = jest.fn(
      () =>
        new Promise<typeof reading>(resolve => {
          settle = resolve;
        }),
    );
    const formatAccount = () => ({ address: "0xC5...C0D8", amount: "1.5 BTC", countervalue: "$9" });
    const { result } = renderFlow({ readAccount, formatAccount });
    const item = showFound(result);

    expect(readAccount).toHaveBeenCalledWith(
      scannedAccount().account.descriptor,
      expect.any(AbortSignal),
    );
    expect(result.current.view.scanning?.sections).toEqual([]);
    expect(result.current.view.sections).toEqual([]);
    expect(result.current.view.canContinue).toBe(false);

    await act(async () => {
      settle(reading);
    });

    const row = expect.objectContaining({
      accountUUID: item.accountUUID,
      name: "Bitcoin 1",
      address: "0xC5...C0D8",
      amount: "1.5 BTC",
      countervalue: "$9",
    });
    expect(result.current.view.scanning?.sections).toEqual([
      { id: "new", title: "New account", rows: [row] },
    ]);
    expect(result.current.view.sections).toEqual([
      { id: "new", title: "New account", rows: [row] },
    ]);
  });

  it("should show the account without its figures when the read fails", async () => {
    const { result } = renderFlow({
      readAccount: () => Promise.reject(new Error("no node")),
      formatAccount: () => ({ address: "0xC5...C0D8", amount: "1.5 BTC" }),
    });
    showFound(result);
    await act(async () => undefined);

    const [row] = rowsOf(result.current.view.sections);
    expect(row).toEqual(expect.objectContaining({ name: "Bitcoin 1" }));
    expect(row).not.toHaveProperty("amount");
  });

  it("should read a found account only once", async () => {
    const readAccount = jest.fn(async () => reading);
    const { result } = renderFlow({ readAccount });
    showFound(result);
    showFound(result);
    await act(async () => undefined);

    expect(readAccount).toHaveBeenCalledTimes(1);
  });

  it("should not read an account the wallet already holds", async () => {
    const readAccount = jest.fn(async () => reading);
    const { result, store } = renderFlow({ readAccount });
    const { account } = scannedAccount();
    act(() => {
      store.dispatch(
        remoteAccountsAdded([
          { accountUUID: computeAccountUUID(account.descriptor), descriptor: account.descriptor },
        ]),
      );
    });
    showFound(result);
    await act(async () => undefined);

    expect(readAccount).not.toHaveBeenCalled();
  });

  it("should abort the pending account reads when the flow closes", async () => {
    const signals: AbortSignal[] = [];
    const readAccount = jest.fn((_descriptor: unknown, signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<typeof reading>(() => undefined);
    });
    const { result, unmount } = renderFlow({ readAccount });
    showFound(result);

    expect(signals[0]?.aborted).toBe(false);
    unmount();
    expect(signals[0]?.aborted).toBe(true);
  });

  it("should show the add failure", async () => {
    const { result } = renderFlow({
      add: async () => {
        throw new Error("nope");
      },
    });
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });

    await act(async () => {
      result.current.view.onContinue();
    });

    expect(result.current.view.notice).toBe(addAccountFlowLabels.addFailed);
    expect(mockOperation.fail).toHaveBeenCalled();
  });

  it("should show the scan page once the scan starts and keep the executor hidden", () => {
    const { result } = renderFlow();

    expect(result.current.view.scanning).toBeNull();
    startScan(result);

    expect(result.current.view.scanning?.title).toBe(addAccountFlowLabels.scanning);
    expect(result.current.scan?.hidden).toBe(true);
  });

  it("should offer the account found while scanning for selection once the scan is done", () => {
    const { result } = renderFlow();
    const item = showFound(result);

    expect(rowsOf(result.current.view.scanning?.sections)).toEqual([
      expect.objectContaining({ accountUUID: item.accountUUID }),
    ]);

    emitScanResult(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });

    expect(result.current.view.scanning).toBeNull();
    expect(result.current.view.visible).toBe(true);
    expect(rowsOf(result.current.view.sections)).toEqual([
      expect.objectContaining({ accountUUID: item.accountUUID, selected: true }),
    ]);
  });

  it("should record that the user stopped the scan", () => {
    const { result } = renderFlow();
    const stop = startScan(result);
    act(() => {
      result.current.view.scanning?.onStop();
    });
    emitScanResult(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });

    expect(stop).toHaveBeenCalledTimes(1);

    expect(mockOperation.annotate).toHaveBeenCalledWith({
      step: "selecting",
      scan_stopped_by_user: true,
    });
  });
});

function readyToAdd(add: AddAccountFlowProps<undefined, "swap">["add"], onComplete = jest.fn()) {
  const rendered = renderFlow({ add, onComplete });
  publishScan(rendered.result);
  act(() => {
    rendered.result.current.scan?.intent.onJobComplete?.();
  });
  return rendered;
}

function startAdding(add: AddAccountFlowProps<undefined, "swap">["add"], onComplete = jest.fn()) {
  const rendered = readyToAdd(add, onComplete);
  act(() => {
    rendered.result.current.view.onContinue();
  });
  return rendered;
}

function deferred() {
  const settle: { resolve?: () => void } = {};
  const promise = new Promise<void>(resolve => {
    settle.resolve = resolve;
  });
  return { promise, resolve: () => settle.resolve?.() };
}

describe("the page shown once the accounts are added", () => {
  it("should keep the added accounts on screen without letting the user change or confirm them", async () => {
    const flow = readyToAdd(async accounts => {
      flow.store.dispatch(
        remoteAccountsAdded(
          accounts.map(({ descriptor }) => ({
            accountUUID: computeAccountUUID(descriptor),
            descriptor,
          })),
        ),
      );
    });
    const { result } = flow;
    const rows = rowsOf(result.current.view.sections);

    await act(async () => {
      result.current.view.onContinue();
    });

    expect(result.current.view.visible).toBe(true);
    expect(result.current.view.canContinue).toBe(false);
    expect(rowsOf(result.current.view.sections)).toEqual(rows);

    act(() => result.current.view.onToggle(rows[0].accountUUID));

    expect(rowsOf(result.current.view.sections)).toEqual(rows);
  });
});

describe("the add account operation with the real tracker", () => {
  const sink = {
    isRecording: () => true,
    start: jest.fn(),
    annotate: jest.fn(),
    succeed: jest.fn(),
    fail: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseOperation.current = jest.requireActual(
      "@shared/observability-operations-react",
    ).useOperation;
    setOperationSink(sink);
  });

  afterEach(() => {
    failOperation(ADD_ACCOUNT_OPERATION, "ERROR");
    setOperationSink(null);
    mockUseOperation.current = () => mockOperation;
  });

  it("should record a second attempt when the user confirms again after a failed add", async () => {
    const onComplete = jest.fn();
    const add = jest.fn().mockRejectedValueOnce(new Error("nope")).mockResolvedValue(undefined);
    const { result } = readyToAdd(add, onComplete);
    await act(async () => {
      result.current.view.onContinue();
    });

    expect(result.current.view.notice).toBe(addAccountFlowLabels.addFailed);
    expect(result.current.view.canContinue).toBe(true);

    await act(async () => {
      result.current.view.onContinue();
    });

    expect(sink.fail).toHaveBeenCalledTimes(1);
    expect(sink.start).toHaveBeenCalledTimes(2);
    expect(sink.start.mock.calls[0]).toContainEqual(expect.objectContaining({ attempt: 1 }));
    expect(sink.start.mock.calls[1]).toContainEqual(expect.objectContaining({ attempt: 2 }));
    expect(sink.succeed).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("should record success when the flow unmounts while the add is pending", async () => {
    const release: { current?: () => void } = {};
    const adding = new Promise<void>(resolve => {
      release.current = resolve;
    });
    const onComplete = jest.fn();
    const { unmount } = startAdding(() => adding, onComplete);

    unmount();
    await Promise.resolve();
    expect(sink.fail).not.toHaveBeenCalled();

    await act(async () => {
      release.current?.();
    });

    expect(sink.succeed).toHaveBeenCalledTimes(1);
    expect(sink.succeed).toHaveBeenCalledWith(
      ADD_ACCOUNT_OPERATION,
      undefined,
      expect.objectContaining({ accounts_added: 1 }),
    );
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("should report the number of accounts the add says it added", async () => {
    const onComplete = jest.fn();
    startAdding(async () => ({ added: 0 }), onComplete);

    await act(async () => {
      await Promise.resolve();
    });

    expect(sink.succeed).toHaveBeenCalledWith(
      ADD_ACCOUNT_OPERATION,
      undefined,
      expect.objectContaining({ accounts_added: 0 }),
    );
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("should abandon the operation when the flow unmounts and the add then fails", async () => {
    const fail: { current?: (error: Error) => void } = {};
    const adding = new Promise<void>((_resolve, reject) => {
      fail.current = reject;
    });
    const { unmount } = startAdding(() => adding);

    unmount();
    await act(async () => {
      fail.current?.(new Error("storage full"));
    });

    expect(sink.succeed).not.toHaveBeenCalled();
    expect(sink.fail).toHaveBeenCalledTimes(1);
    expect(sink.fail).toHaveBeenCalledWith(
      ADD_ACCOUNT_OPERATION,
      undefined,
      "ABANDONED",
      expect.objectContaining({ trigger: "unmount" }),
    );
  });

  it("should abandon the operation when the flow unmounts without an add pending", () => {
    const { result, unmount } = renderFlow();
    publishScan(result);

    unmount();

    expect(sink.fail).toHaveBeenCalledWith(
      ADD_ACCOUNT_OPERATION,
      undefined,
      "ABANDONED",
      expect.objectContaining({ trigger: "unmount" }),
    );
  });

  it("should leave the discoveries of a later flow alone when a pending add settles", async () => {
    const release: { current?: () => void } = {};
    const adding = new Promise<void>(resolve => {
      release.current = resolve;
    });
    const first = startAdding(() => adding);
    first.unmount();

    const kept = mockAddressAccountDescriptor({ key: "later" });
    const keptId = computeAccountUUID(kept);
    first.store.dispatch(discoveredAccountsRegistered([{ accountUUID: keptId, descriptor: kept }]));

    await act(async () => {
      release.current?.();
    });

    expect(first.store.getState().discoveredAccounts[keptId]).toEqual(kept);
  });

  it("should not end the operation of another flow when this flow never owned one", async () => {
    const first = deferred();
    const second = deferred();
    startAdding(() => first.promise).unmount();
    startAdding(() => second.promise).unmount();
    await Promise.resolve();

    await act(async () => {
      second.resolve();
    });
    expect(sink.succeed).not.toHaveBeenCalled();
    expect(sink.fail).not.toHaveBeenCalled();

    await act(async () => {
      first.resolve();
    });
    expect(sink.succeed).toHaveBeenCalledTimes(1);
  });

  it("should record success when the add itself removes the flow before it re-renders", async () => {
    const adding = deferred();
    const onComplete = jest.fn();
    const flow = readyToAdd(() => {
      flow.unmount();
      return adding.promise;
    }, onComplete);

    act(() => {
      flow.result.current.view.onContinue();
    });
    expect(sink.fail).not.toHaveBeenCalled();

    await act(async () => {
      adding.resolve();
    });

    expect(sink.succeed).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe("the add account screens", () => {
  it("should mount the scan session with the source flow", async () => {
    const seen: { sourceFlow?: string } = {};
    const store = configureStore({
      reducer: {
        accountEntries: accountsSlice.reducer,
        discoveredAccounts: discoveredAccountsSlice.reducer,
      },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware({
          thunk: { extraArgument: accountDataExtra([]) },
        }),
    });
    const props: AddAccountFlowProps<undefined, "swap"> = {
      currency: mockCryptoCurrency(),
      sourceFlow: "swap",
      onComplete: () => undefined,
      onCancel: () => undefined,
      derive: () => () => {
        throw new Error("unused");
      },
      complete: () => () => {
        throw new Error("unused");
      },
      needsCompletion: () => false,
      add: async () => undefined,
      buildSetupInput: async () => undefined,
      Executor: ({ sourceFlow }) => {
        seen.sourceFlow = sourceFlow;
        return <div>executor</div>;
      },
    };

    render(
      <Provider store={store}>
        <AddAccount {...props} />
      </Provider>,
      { wrapper: I18nWrapper },
    );

    expect(await screen.findByText("executor")).toBeTruthy();
    expect(seen.sourceFlow).toBe("swap");
  });

  it("should show the completion prompt", () => {
    render(
      <CompleteAccountsIntentView
        jobState={undefined}
        extraProps={{ lock: <div>lock</div> }}
        onClose={() => undefined}
      />,
      { wrapper: I18nWrapper },
    );

    expect(screen.getByText(addAccountCompletionLabels.pending)).toBeTruthy();
  });
});

describe("the add account tracking", () => {
  const newFlow = { flow: TRACKING_NAMES.flow, addAccountFlow: NEW_ADD_ACCOUNT_FLOW };
  const keepRoutes = { updateRoutes: true, refreshSource: true };

  beforeEach(() => {
    jest.clearAllMocks();
    mockDiscovery.error = undefined;
  });

  function finishEmptyScan(result: ReturnType<typeof renderFlow>["result"]) {
    act(() => {
      result.current.scan?.intent.onResult?.([]);
      result.current.scan?.intent.onJobStateChanged?.({ type: "done", items: [] });
    });
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
  }

  it("does not track the scanning page before the scan starts", () => {
    renderFlow();

    expect(trackPage).not.toHaveBeenCalled();
  });

  it("tracks the scanning page once, when the scan starts", () => {
    const { result } = renderFlow();

    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });
    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });

    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith(
      { category: TRACKING_NAMES.scanningPage, props: { ...newFlow, source: "swap" } },
      keepRoutes,
    );
  });

  it("does not track the scanning page while the family's intro holds the scan back", () => {
    const { result } = renderFlow({ ConnectedIntro: () => null });

    act(() => {
      result.current.scan?.intent.onJobStateChanged?.({
        type: "scanning",
        items: [],
        stop: () => undefined,
      });
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });

    expect(trackPage).not.toHaveBeenCalled();
  });

  it("tracks the scanning page once the family's intro is allowed", async () => {
    const { result } = renderFlow({ ConnectedIntro: () => null });
    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });

    await act(async () => {
      result.current.view.intro?.onAllow();
      await Promise.resolve();
    });

    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith(
      { category: TRACKING_NAMES.scanningPage, props: { ...newFlow, source: "swap" } },
      keepRoutes,
    );
  });

  it("tracks the accounts page when the scan found accounts to choose from", () => {
    const { result } = renderFlow();
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });

    expect(trackPage).toHaveBeenLastCalledWith(
      { category: TRACKING_NAMES.foundPage, props: { ...newFlow, source: "swap" } },
      keepRoutes,
    );
  });

  it("tracks the cannot add page when the scan found nothing", () => {
    const { result } = renderFlow();
    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });
    finishEmptyScan(result);

    expect(trackPage).toHaveBeenLastCalledWith(
      {
        category: TRACKING_NAMES.cannotAddPage,
        props: { ...newFlow, source: "swap", reason: "NO_ASSOCIATED_ACCOUNTS" },
      },
      keepRoutes,
    );
    expect(trackPage).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ category: TRACKING_NAMES.scanningPage }),
      keepRoutes,
    );
  });

  it("tracks no page but the scanning page for a scan that fails", async () => {
    const { result } = renderFlow();
    await failScan(result, new Error("boom"));

    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({ category: TRACKING_NAMES.scanningPage }),
      keepRoutes,
    );
  });

  it("tracks a button click with the flow and the page it is on", () => {
    const { result } = renderFlow();
    startScan(result);
    act(() => {
      result.current.view.scanning?.onStop();
    });

    expect(track).toHaveBeenCalledWith("button_clicked", {
      ...newFlow,
      button: TRACKING_NAMES.buttons.stop,
      page: TRACKING_NAMES.scanButtonPage,
    });
  });

  it("tracks the continue button", () => {
    const { result } = renderFlow();
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });

    act(() => {
      result.current.view.onContinue();
    });

    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ button: TRACKING_NAMES.buttons.continue }),
    );
  });

  it("shows the family's intro on the page, not in the device dialog, once connected", () => {
    const ConnectedIntro = () => null;
    const { result } = renderFlow({ ConnectedIntro });
    expect(result.current.view.intro).toBeNull();

    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });

    expect(result.current.view.intro?.Component).toBe(ConnectedIntro);
    expect(result.current.scan?.gate).toBeUndefined();
    expect(result.current.scan?.hidden).toBe(true);
  });

  it("replaces the intro with the scanning page once it is allowed", async () => {
    const { result } = renderFlow({ ConnectedIntro: () => null });
    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });

    await act(async () => {
      result.current.view.intro?.onAllow();
      await Promise.resolve();
    });

    expect(result.current.view.intro).toBeNull();
    expect(result.current.view.scanning).not.toBeNull();
  });

  it("leaves the flow when the intro is cancelled", () => {
    const onCancel = jest.fn();
    const { result } = renderFlow({ onCancel, ConnectedIntro: () => null });
    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });

    act(() => result.current.view.intro?.onCancel());

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("shows no intro for a family without one", () => {
    const { result } = renderFlow();

    act(() => {
      result.current.scan?.intent.input.startScan(device()).subscribe();
    });

    expect(result.current.view.intro).toBeNull();
  });

  it("words the continue button after the variant and the selected count", () => {
    const { result } = renderFlow({ continueVariant: "share-view-key" });
    const { item } = scannedAccount();
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
    expect(result.current.view.continueLabel).toBe("Share view key");

    act(() => {
      result.current.view.onToggle(item.accountUUID);
    });

    expect(result.current.view.continueLabel).toBe("Share view keys");
  });

  describe("when the user refuses on the device during completion", () => {
    function askCompletion(result: ReturnType<typeof renderFlow>["result"]) {
      publishScan(result);
      act(() => {
        result.current.scan?.intent.onJobComplete?.();
      });
      act(() => {
        result.current.view.onContinue();
      });
    }

    it("tracks the rejection once with the device model and connection", async () => {
      const { account } = scannedAccount();
      const { result } = renderFlow({
        needsCompletion: () => true,
        device: { modelId: "stax", transport: "usb" },
      });
      askCompletion(result);

      await act(async () => {
        result.current.complete?.intent.onResult?.([
          { source: account.descriptor, state: { type: "refused" } },
        ]);
        result.current.complete?.intent.onJobComplete?.();
      });

      const rejections = jest
        .mocked(track)
        .mock.calls.filter(([name]) => name === "add_account_rejected_on_device");
      expect(rejections).toEqual([
        [
          "add_account_rejected_on_device",
          { ...newFlow, page: TRACKING_NAMES.foundPage, modelId: "stax", connectionType: "usb" },
        ],
      ]);
    });

    it("tracks the rejection with the device of the completion connection, not the first one", async () => {
      const { account } = scannedAccount();
      const toDevice = jest.fn(() => ({ modelId: "nanoX", transport: "ble" as const }));
      const { result } = renderFlow({
        needsCompletion: () => true,
        complete: () => () => EMPTY,
        device: { modelId: "stax", transport: "usb" },
        toDevice,
      });
      askCompletion(result);

      await act(async () => {
        result.current.complete?.intent.input.startScan(device()).subscribe();
        result.current.complete?.intent.onResult?.([
          { source: account.descriptor, state: { type: "refused" } },
        ]);
        result.current.complete?.intent.onJobComplete?.();
      });

      expect(toDevice).toHaveBeenCalledWith(expect.objectContaining({ sessionId: "session" }));
      expect(track).toHaveBeenCalledWith(
        "add_account_rejected_on_device",
        expect.objectContaining({ modelId: "nanoX", connectionType: "ble" }),
      );
    });

    it("tracks the rejection without device properties when nothing describes the device", async () => {
      const { account } = scannedAccount();
      const { result } = renderFlow({ needsCompletion: () => true });
      askCompletion(result);

      await act(async () => {
        result.current.complete?.intent.onResult?.([
          { source: account.descriptor, state: { type: "refused" } },
        ]);
        result.current.complete?.intent.onJobComplete?.();
      });

      expect(track).toHaveBeenCalledWith(
        "add_account_rejected_on_device",
        expect.objectContaining({ modelId: undefined, connectionType: undefined }),
      );
    });

    it("does not track a rejection when the completion fails", async () => {
      const { account } = scannedAccount();
      const { result } = renderFlow({ needsCompletion: () => true });
      askCompletion(result);

      await act(async () => {
        result.current.complete?.intent.onResult?.([
          { source: account.descriptor, state: { type: "failed", error: new Error("seed") } },
        ]);
        result.current.complete?.intent.onJobComplete?.();
      });

      expect(track).not.toHaveBeenCalledWith("add_account_rejected_on_device", expect.anything());
    });
  });
});

describe("the add account hand off of an account the wallet already holds empty", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDiscovery.error = undefined;
  });

  function holdScannedAccount(store: ReturnType<typeof renderFlow>["store"]) {
    const { account } = scannedAccount();
    act(() => {
      store.dispatch(
        remoteAccountsAdded([
          { accountUUID: computeAccountUUID(account.descriptor), descriptor: account.descriptor },
        ]),
      );
    });
    return account;
  }

  function endScan(result: ReturnType<typeof renderFlow>["result"]) {
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });
  }

  it("hands the held empty account to the app and ends the journey there", async () => {
    const onAlreadyEmpty = jest.fn();
    const onCancel = jest.fn();
    const onComplete = jest.fn();
    const { result, store, unmount } = renderFlow({ onAlreadyEmpty, onCancel, onComplete });
    const account = holdScannedAccount(store);

    endScan(result);

    expect(onAlreadyEmpty).toHaveBeenCalledTimes(1);
    expect(onAlreadyEmpty).toHaveBeenCalledWith(account.descriptor);
    expect(result.current.view.visible).toBe(false);
    expect(mockOperation.succeed).toHaveBeenCalledWith({ outcome: "already_empty_account" });
    unmount();
    await Promise.resolve();
    expect(onCancel).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("leaves the cannot add page to the app", () => {
    const { result, store } = renderFlow({ onAlreadyEmpty: jest.fn() });
    holdScannedAccount(store);

    endScan(result);

    expect(trackPage).not.toHaveBeenCalledWith(
      expect.objectContaining({ category: TRACKING_NAMES.cannotAddPage }),
      expect.anything(),
    );
  });

  it("shows its own notice when the app does not take the hand off", () => {
    const { result, store } = renderFlow();
    holdScannedAccount(store);

    endScan(result);

    expect(result.current.view.visible).toBe(true);
    expect(result.current.view.notice).toBeDefined();
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({ category: TRACKING_NAMES.cannotAddPage }),
      expect.anything(),
    );
  });
});

describe("the add account hand off of a scan that leaves nothing to add", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDiscovery.error = undefined;
  });

  function endEmptyScan(result: ReturnType<typeof renderFlow>["result"]) {
    startScan(result);
    act(() => {
      result.current.scan?.intent.onResult?.([]);
      result.current.scan?.intent.onJobComplete?.();
    });
  }

  it("hands an empty scan to the app and ends the journey there", async () => {
    const onCannotAdd = jest.fn();
    const onCancel = jest.fn();
    const { result, unmount } = renderFlow({ onCannotAdd, onCancel });

    endEmptyScan(result);

    expect(onCannotAdd).toHaveBeenCalledTimes(1);
    expect(onCannotAdd).toHaveBeenCalledWith(
      addAccountFlowLabels.nothingToAdd,
      "NO_ASSOCIATED_ACCOUNTS",
    );
    expect(mockOperation.succeed).toHaveBeenCalledWith({ outcome: "nothing_to_add" });
    expect(trackPage).not.toHaveBeenCalledWith(
      expect.objectContaining({ category: TRACKING_NAMES.cannotAddPage }),
      expect.anything(),
    );
    unmount();
    await Promise.resolve();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("keeps the scan page on screen until the app replaces it", () => {
    const { result } = renderFlow({ onCannotAdd: jest.fn() });

    endEmptyScan(result);

    expect(result.current.scan).toBeNull();
    expect(result.current.view.scanning).not.toBeNull();
    expect(result.current.view.visible).toBe(false);
  });

  it("hands a failed scan to the app and fails the operation", async () => {
    const onCannotAdd = jest.fn();
    const { result } = renderFlow({ onCannotAdd });

    await failScan(result, new Error("boom"));

    expect(onCannotAdd).toHaveBeenCalledWith(addAccountFlowLabels.scanFailed, undefined);
    expect(mockOperation.fail).toHaveBeenCalledWith("ERROR", expect.anything());
  });

  it("hands a region restriction to the app with its own message", async () => {
    const onCannotAdd = jest.fn();
    const { result } = renderFlow({ onCannotAdd });

    await failScan(
      result,
      Object.assign(new Error("blocked"), { name: "CurrencyRegionRestrictedError" }),
    );

    expect(onCannotAdd).toHaveBeenCalledWith(addAccountFlowLabels.regionRestricted, undefined);
  });

  it("hands a setup that fails to the app", () => {
    const onCannotAdd = jest.fn();
    const { result } = renderFlow({ onCannotAdd });

    act(() => {
      result.current.scan?.onSetupFailed();
    });

    expect(onCannotAdd).toHaveBeenCalledWith(addAccountFlowLabels.scanFailed, undefined);
    expect(mockOperation.fail).toHaveBeenCalled();
  });
});
