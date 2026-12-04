import { act, renderHook, waitFor } from "@testing-library/react";
import { remoteAccountsAdded } from "@domain/entity-account";
import { fetchAccountData } from "@domain/api-account-data";
import { selectAccountDataStatus } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import type { AccountStatus } from "@domain/entity-account-status";
import { mockAccountStatus, mockAssetStatus } from "@domain/entity-account-status/schema.mock";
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
  it("should show LINK on OP from a descriptor without reading account usage", async () => {
    const descriptor = mockAddressAccountDescriptor({ network: "optimism" });
    const uuid = computeAccountUUID(descriptor);
    const accountStatus = jest.fn(async () => {
      throw new Error("account usage is unavailable");
    });
    const { store, wrapper } = setup({ accountStatus });
    store.dispatch(remoteAccountsAdded([{ descriptor, accountUUID: uuid }]));
    const link = CryptoOrTokenCurrencyIdSchema.parse("optimism/erc20/chainlink");
    const { result } = renderHook(() => useReceiveScreenData(uuid, link, false), { wrapper });
    await waitFor(() => expect(result.current.data.type).toBe("ready"));
    expect(accountStatus).not.toHaveBeenCalled();
    expect(result.current.accountStatus).toBeUndefined();
  });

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
      accountStatus: async () => mockAccountStatus({ gate: { type: "onboarding" } }),
      receive: async () => Promise.reject(new Error("no address yet")),
    });
    const { result } = renderHook(() => useReceiveScreenData(accountUUID, ETH), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual({ type: "onboardingRequired" }));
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

  it("should wait for the account status before failing, and ask to onboard", async () => {
    const accountStatusRead = deferred<AccountStatus>();
    const { store, wrapper } = setup({
      accountStatus: () => accountStatusRead.promise,
      receive: async () => Promise.reject(new Error("no address yet")),
    });
    const { result, types } = renderRecordingTypes(wrapper);
    await waitFor(() =>
      expect(
        selectAccountDataStatus(store.getState(), "receive", accountUUID)?.error,
      ).toBeDefined(),
    );
    expect(result.current.data).toEqual({ type: "loading" });

    act(() => accountStatusRead.answer(mockAccountStatus({ gate: { type: "onboarding" } })));

    await waitFor(() => expect(result.current.data).toEqual({ type: "onboardingRequired" }));
    expect(types).not.toContain("error");
  });

  it("should wait for a stored status being read again before failing, and ask to onboard", async () => {
    const refreshedStatus = deferred<AccountStatus>();
    const readAccountStatus = jest
      .fn<Promise<AccountStatus>, []>()
      .mockResolvedValueOnce(mockAccountStatus())
      .mockReturnValueOnce(refreshedStatus.promise);
    const { store, wrapper } = setup({
      accountStatus: readAccountStatus,
      receive: async () => Promise.reject(new Error("no address yet")),
    });
    await store.dispatch(fetchAccountData("accountStatus", testDescriptor));
    void store.dispatch(fetchAccountData("accountStatus", testDescriptor, { maxAge: 0 }));

    const { result, types } = renderRecordingTypes(wrapper);
    await waitFor(() =>
      expect(
        selectAccountDataStatus(store.getState(), "receive", accountUUID)?.error,
      ).toBeDefined(),
    );
    expect(result.current.data).toEqual({ type: "loading" });

    act(() => refreshedStatus.answer(mockAccountStatus({ gate: { type: "onboarding" } })));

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
