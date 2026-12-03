import { act, renderHook, waitFor } from "@testing-library/react";
import { fetchAccountData } from "@domain/api-account-data";
import { selectAccountDataStatus } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import type { AccountGateStatus, AccountStatus } from "@domain/entity-account-status";
import {
  mockAccountGateStatus,
  mockAccountStatus,
  mockAssetStatus,
} from "@domain/entity-account-status/schema.mock";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import {
  makeReceiveTestStore,
  receiveTestWrapper,
  testAccountUUID as accountUUID,
  testDescriptor,
  testReceive as receive,
} from "../../__tests__/receiveTestStore";
import { useReceiveScreenData } from "./useReceiveScreenData";

const ETH = CryptoOrTokenCurrencyIdSchema.parse("ethereum");
const USDC = CryptoOrTokenCurrencyIdSchema.parse(
  "ethereum/erc20/usd__coin_0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
);

const setup = (reads: Parameters<typeof makeReceiveTestStore>[0]) => {
  const store = makeReceiveTestStore(reads);
  return { store, wrapper: receiveTestWrapper(store) };
};

const deferred = <T,>() => {
  let answer: ((value: T) => void) | undefined;
  const promise = new Promise<T>(resolve => {
    answer = resolve;
  });
  return { promise, answer: (value: T) => answer?.(value) };
};

const renderRecordingTypes = (wrapper: ReturnType<typeof receiveTestWrapper>) => {
  const types: string[] = [];
  const { result } = renderHook(
    () => {
      const screenData = useReceiveScreenData(accountUUID, ETH);
      types.push(screenData.data.type);
      return screenData;
    },
    { wrapper },
  );
  return { result, types };
};

describe("useReceiveScreenData", () => {
  it("should load, then be ready with the account's receive", async () => {
    const { wrapper } = setup({});
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, ETH), { wrapper });

    expect(result.current.data).toEqual({ type: "loading" });
    await waitFor(() => expect(result.current.data).toEqual({ type: "ready", receive }));
  });

  it("should read the asset status of the native coin too, the source answering no gate", async () => {
    const assetStatus = jest.fn(async (_target, query) => ({
      assetId: query!.assetId,
      status: mockAssetStatus(),
    }));
    const { wrapper } = setup({ assetStatus });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, ETH), { wrapper });

    await waitFor(() => expect(result.current.data.type).toBe("ready"));
    expect(assetStatus).toHaveBeenCalledWith(expect.anything(), { assetId: ETH });
  });

  it("should ask to activate a token the account must opt in to", async () => {
    const { wrapper } = setup({
      assetStatus: async (_target, query) => ({
        assetId: query!.assetId,
        status: mockAssetStatus({ gate: { type: "activation" } }),
      }),
    });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, USDC), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual({ type: "activationRequired" }));
  });

  it("should read the gate again, once the user may have activated the token", async () => {
    const gate = jest.fn(async () => mockAssetStatus({ gate: { type: "activation" } }));
    const { wrapper } = setup({
      assetStatus: async (_target, query) => ({ assetId: query!.assetId, status: await gate() }),
    });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, USDC), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ type: "activationRequired" }));

    gate.mockResolvedValue(mockAssetStatus());
    act(() => result.current.refreshGate());

    await waitFor(() => expect(result.current.data).toEqual({ type: "ready", receive }));
  });

  it("should keep reading the gate while it stays, then show the address once activated", async () => {
    const gate = jest.fn(async () => mockAssetStatus({ gate: { type: "activation" } }));
    const { wrapper } = setup({
      assetStatus: async (_target, query) => ({ assetId: query!.assetId, status: await gate() }),
    });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, USDC), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ type: "activationRequired" }));
    jest.useFakeTimers();

    act(() => result.current.refreshGate());
    await act(async () => {});
    expect(result.current.data).toEqual({ type: "activationRequired" });

    gate.mockResolvedValue(mockAssetStatus());
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    jest.useRealTimers();

    await waitFor(() => expect(result.current.data).toEqual({ type: "ready", receive }));
  });

  it("should ask to onboard the account", async () => {
    const { wrapper } = setup({
      accountGate: async () => mockAccountGateStatus({ gate: { type: "onboarding" } }),
      receive: async () => Promise.reject(new Error("no address yet")),
    });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, ETH), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual({ type: "onboardingRequired" }));
  });

  it("should show the address without waiting for the account status", async () => {
    const { wrapper } = setup({ accountStatus: () => new Promise<AccountStatus>(() => {}) });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, ETH), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual({ type: "ready", receive }));
    expect(result.current.accountStatus).toBeUndefined();
  });

  it("should show the address when the account status read fails", async () => {
    const { wrapper } = setup({ accountStatus: async () => Promise.reject(new Error("down")) });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, ETH), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual({ type: "ready", receive }));
  });

  it("should return the account status once read, for the family config", async () => {
    const { wrapper } = setup({ accountStatus: async () => mockAccountStatus({ used: false }) });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, ETH), { wrapper });

    await waitFor(() =>
      expect(result.current.accountStatus).toEqual(mockAccountStatus({ used: false })),
    );
  });

  it("should fail, then read the failed kind again on retry", async () => {
    const readReceive = jest
      .fn<Promise<typeof receive>, []>()
      .mockRejectedValueOnce(new Error("sync failed"))
      .mockResolvedValue(receive);
    const { wrapper } = setup({ receive: readReceive });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, ETH), { wrapper });

    await waitFor(() =>
      expect(result.current.data).toEqual({
        type: "error",
        retry: expect.any(Function),
        error: { name: "Error", message: "sync failed" },
      }),
    );
    const { data } = result.current;
    act(() => {
      if (data.type === "error") data.retry();
    });

    await waitFor(() => expect(result.current.data).toEqual({ type: "ready", receive }));
    expect(readReceive).toHaveBeenCalledTimes(2);
  });

  it("should not show the error of an earlier screen's read when opened again", async () => {
    const readReceive = jest
      .fn<Promise<typeof receive>, []>()
      .mockRejectedValueOnce(new Error("sync failed"))
      .mockResolvedValue(receive);
    const { store, wrapper } = setup({ receive: readReceive });
    const earlier = renderHook(() => useReceiveScreenData(accountUUID, ETH), { wrapper });
    await waitFor(() => expect(earlier.result.current.data.type).toBe("error"));
    earlier.unmount();
    expect(selectAccountDataStatus(store.getState(), "receive", accountUUID)?.error).toBeDefined();

    const { result, types } = renderRecordingTypes(wrapper);

    await waitFor(() => expect(result.current.data).toEqual({ type: "ready", receive }));
    expect(types[0]).toBe("loading");
    expect(types).not.toContain("error");
  });

  it("should not show the error of an earlier read when returning to it through a cached one", async () => {
    const assetStatus = jest.fn(async (_target, query) => {
      if (query!.assetId === USDC) throw new Error("asset status failed");
      return { assetId: query!.assetId, status: mockAssetStatus() };
    });
    const { wrapper } = setup({ assetStatus });
    const types: string[] = [];
    const { result, rerender } = renderHook(
      ({ assetId }) => {
        const screenData = useReceiveScreenData(accountUUID, assetId);
        types.push(`${assetId === USDC ? "USDC" : "ETH"}:${screenData.data.type}`);
        return screenData;
      },
      { wrapper, initialProps: { assetId: ETH } },
    );
    await waitFor(() => expect(result.current.data.type).toBe("ready"));
    rerender({ assetId: USDC });
    await waitFor(() => expect(result.current.data.type).toBe("error"));

    rerender({ assetId: ETH });
    expect(result.current.data.type).toBe("ready");
    types.length = 0;
    rerender({ assetId: USDC });

    expect(types[0]).toBe("USDC:loading");
  });

  it("should wait for the account gate before failing, and ask to onboard", async () => {
    const accountGateRead = deferred<AccountGateStatus>();
    const { store, wrapper } = setup({
      accountGate: () => accountGateRead.promise,
      receive: async () => Promise.reject(new Error("no address yet")),
    });
    const { result, types } = renderRecordingTypes(wrapper);
    await waitFor(() =>
      expect(
        selectAccountDataStatus(store.getState(), "receive", accountUUID)?.error,
      ).toBeDefined(),
    );
    expect(result.current.data).toEqual({ type: "loading" });

    act(() => accountGateRead.answer(mockAccountGateStatus({ gate: { type: "onboarding" } })));

    await waitFor(() => expect(result.current.data).toEqual({ type: "onboardingRequired" }));
    expect(types).not.toContain("error");
  });

  it("should wait for a stored gate being read again before failing, and ask to onboard", async () => {
    const refreshedGate = deferred<AccountGateStatus>();
    const readAccountGate = jest
      .fn<Promise<AccountGateStatus>, []>()
      .mockResolvedValueOnce(mockAccountGateStatus())
      .mockReturnValueOnce(refreshedGate.promise);
    const { store, wrapper } = setup({
      accountGate: readAccountGate,
      receive: async () => Promise.reject(new Error("no address yet")),
    });
    await store.dispatch(fetchAccountData("accountGate", testDescriptor));
    void store.dispatch(fetchAccountData("accountGate", testDescriptor, { maxAge: 0 }));

    const { result, types } = renderRecordingTypes(wrapper);
    await waitFor(() =>
      expect(
        selectAccountDataStatus(store.getState(), "receive", accountUUID)?.error,
      ).toBeDefined(),
    );
    expect(result.current.data).toEqual({ type: "loading" });

    act(() => refreshedGate.answer(mockAccountGateStatus({ gate: { type: "onboarding" } })));

    await waitFor(() => expect(result.current.data).toEqual({ type: "onboardingRequired" }));
    expect(types).not.toContain("error");
  });

  it("should stay ready while the stored kinds are read again", async () => {
    const refreshedReceive = deferred<typeof receive>();
    const readReceive = jest
      .fn<Promise<typeof receive>, []>()
      .mockResolvedValueOnce(receive)
      .mockReturnValueOnce(refreshedReceive.promise);
    const { store, wrapper } = setup({ receive: readReceive });
    const { result, types } = renderRecordingTypes(wrapper);
    await waitFor(() => expect(result.current.data).toEqual({ type: "ready", receive }));

    act(() => result.current.refreshGate());
    await waitFor(() => expect(readReceive).toHaveBeenCalledTimes(2));
    expect(
      selectAccountDataStatus(store.getState(), "receive", accountUUID)?.request,
    ).toBeDefined();
    expect(result.current.data).toEqual({ type: "ready", receive });

    act(() => refreshedReceive.answer(receive));

    await waitFor(() =>
      expect(
        selectAccountDataStatus(store.getState(), "receive", accountUUID)?.request,
      ).toBeUndefined(),
    );
    expect(types.slice(types.indexOf("ready"))).not.toContain("loading");
  });

  it("should fail with AccountNotFound for an account the account model does not hold", () => {
    const { wrapper } = setup({});
    const unknownUUID = computeAccountUUID(
      mockAddressAccountDescriptor({ key: "0x0000000000000000000000000000000000000001" }),
    );
    const { result } = renderHook(() => useReceiveScreenData(unknownUUID, ETH), { wrapper });

    const { data } = result.current;
    expect(data.type).toBe("error");
    const error = data.type === "error" ? data.error : undefined;
    expect(error).toBeInstanceOf(Error);
    expect(error).toHaveProperty("name", "AccountNotFound");
  });
});
