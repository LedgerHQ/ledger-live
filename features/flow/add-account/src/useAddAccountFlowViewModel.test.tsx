import React from "react";
import { act, renderHook } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import {
  accountsSlice,
  discoveredAccountsRegistered,
  discoveredAccountsSlice,
} from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { mockCryptoCurrency } from "@domain/entity-currency-crypto/schema.mock";
import { accountDataExtra } from "@domain/api-account-data";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import type { AddAccountFlowProps } from "./AddAccount.types";
import { scanFixture } from "./scanFixture";
import { useAddAccountFlowViewModel } from "./useAddAccountFlowViewModel";

const mockOperation = {
  start: jest.fn(() => false),
  annotate: jest.fn(() => false),
  succeed: jest.fn(() => false),
  fail: jest.fn(() => false),
  isActive: jest.fn(() => false),
};

jest.mock("@shared/i18n", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock("@shared/observability-operations-react", () => ({
  useOperation: () => mockOperation,
}));

jest.mock("@features/platform-account-discovery/descriptor", () => {
  const actual = jest.requireActual("@features/platform-account-discovery/descriptor");
  const { of } = jest.requireActual("rxjs");
  const { mockAddressAccountDescriptor: address } = jest.requireActual(
    "@domain/entity-account-descriptor/schema.mock",
  );
  const { mockCryptoCurrency: currency } = jest.requireActual(
    "@domain/entity-currency-crypto/schema.mock",
  );
  const { candidateOf } = jest.requireActual("@domain/entity-derivation");
  const { scanFixture: fixture } = jest.requireActual("./scanFixture");
  const account = {
    descriptor: address({ key: "ready" }),
    candidate: candidateOf(currency(), "native_segwit", 0),
    status: { used: false, gate: null },
  };
  fixture.account = account;
  return {
    ...actual,
    discoverAccounts: () => of(account),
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
  add = async () => undefined,
}: {
  readonly onComplete?: AddAccountFlowProps<undefined, "swap">["onComplete"];
  readonly add?: AddAccountFlowProps<undefined, "swap">["add"];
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
    onComplete,
    onCancel: () => undefined,
    derive: () => () => {
      throw new Error("unused");
    },
    complete: () => () => {
      throw new Error("unused");
    },
    needsCompletion: () => false,
    add,
    Executor: () => null,
    buildSetupInput: async () => undefined,
  };
  const rendered = renderHook(() => useAddAccountFlowViewModel(props), {
    wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
  });
  return { store, ...rendered };
}

function scannedAccount() {
  const account = scanFixture.account;
  if (!account) throw new Error("missing scanned account");
  return {
    account,
    item: {
      accountUUID: computeAccountUUID(account.descriptor),
      candidate: account.candidate,
      status: account.status,
    },
  };
}

function publishScan(result: ReturnType<typeof renderFlow>["result"]) {
  const { item } = scannedAccount();
  act(() => {
    result.current.scan?.intent.input.startScan(device()).subscribe();
    result.current.scan?.intent.onResult?.([item]);
    result.current.scan?.intent.onJobStateChanged?.({ type: "done", items: [] });
  });
  return item;
}

describe("the add account flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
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

  it("keeps the attempt when the user scans again before the journey ends", () => {
    const { result } = renderFlow();
    publishScan(result);
    act(() => {
      result.current.scan?.intent.onJobComplete?.();
    });

    act(() => {
      result.current.view.onRescan();
    });

    expect(mockOperation.start).toHaveBeenCalledTimes(1);
  });

  it("clears discovered accounts when the flow unmounts", () => {
    const { result, store, unmount } = renderFlow();
    const item = publishScan(result);

    expect(store.getState().discoveredAccounts[item.accountUUID]).toBeDefined();
    unmount();
    expect(store.getState().discoveredAccounts).toEqual({});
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
});
