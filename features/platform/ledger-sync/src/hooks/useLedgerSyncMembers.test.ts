/**
 * @jest-environment jsdom
 */
import { createElement, type ComponentProps, type ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { setupListeners } from "@reduxjs/toolkit/query";
import { Provider } from "react-redux";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import {
  KeyRingNotAllowedError,
  commitKeyRingMemberKey,
  commitKeyRingTree,
  resetKeyRingState,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { LedgerSyncMembersUnresolvedError } from "../errors";
import {
  deferred,
  fakeStream,
  member,
  mockEnvironmentKeyRingClient,
  newTreeUpdate,
} from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useLedgerSyncMembers } from "./useLedgerSyncMembers";

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

type TestStore = ReturnType<typeof renderLedgerSyncHook>["store"];

/** Mounts a consumer in the store of one already mounted, once the clock has moved on. */
async function mountLater<Result>(store: TestStore, hook: () => Result) {
  await new Promise(resolve => setTimeout(resolve, 10));
  return renderHook(hook, {
    wrapper: ({ children }: Readonly<{ children: ReactNode }>) =>
      createElement(Provider, { store } as ComponentProps<typeof Provider>, children),
  });
}

describe("useLedgerSyncMembers", () => {
  it("should list the members of the key tree", async () => {
    const members = [member("member-1"), member("member-2")];
    const client = fakeKeyRingClient({
      getStream: () => fakeStream(),
      listMembers: jest.fn().mockResolvedValue(members),
    });
    const { result } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual(members));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isError).toBe(false);
    expect(result.current.isFetchedAfterMount).toBe(true);
  });

  it("should not list the members while the instance is not a member", () => {
    const listMembers = jest.fn();
    const client = fakeKeyRingClient({ getStream: () => null, listMembers });
    const { result } = renderLedgerSyncHook(
      () => useLedgerSyncMembers({ client, onError: jest.fn() }),
      { trustchain: mockKeyRingState({ trustchain: null }) },
    );

    expect(listMembers).not.toHaveBeenCalled();
    expect(result.current.data).toBeUndefined();
    expect(result.current.isPending).toBe(true);
    expect(result.current.isFetching).toBe(false);
  });

  it("should route a failure to onError", async () => {
    const error = new KeyRingNotAllowedError();
    const onError = jest.fn();
    const client = fakeKeyRingClient({
      getStream: () => fakeStream(),
      listMembers: jest.fn().mockRejectedValue(error),
    });
    const { result } = renderLedgerSyncHook(() => useLedgerSyncMembers({ client, onError }));

    await waitFor(() => expect(onError).toHaveBeenCalledWith(error));
    expect(result.current.error).toBe(error);
    expect(result.current.isError).toBe(true);
  });

  it("should fail with the unresolved members error on a refetch without a member key", async () => {
    const onError = jest.fn();
    const listMembers = jest.fn();
    const client = fakeKeyRingClient({ getStream: () => null, listMembers });
    const { result } = renderLedgerSyncHook(() => useLedgerSyncMembers({ client, onError }), {
      trustchain: mockKeyRingState({ memberCredentials: null }),
    });

    await act(() => result.current.refetch());

    await waitFor(() => expect(onError).toHaveBeenCalled());
    const [error] = onError.mock.calls[0];
    expect(error).toBeInstanceOf(LedgerSyncMembersUnresolvedError);
    expect(String(error)).toBe(
      'LedgerSyncMembersUnresolvedError: ["useGetMembers",null] data is undefined',
    );
    expect(listMembers).not.toHaveBeenCalled();
    expect(result.current.isError).toBe(true);
  });

  it("should not query the members without a member key until a refetch", () => {
    const onError = jest.fn();
    const client = fakeKeyRingClient({ getStream: () => null, listMembers: jest.fn() });
    const { result } = renderLedgerSyncHook(() => useLedgerSyncMembers({ client, onError }), {
      trustchain: mockKeyRingState({ memberCredentials: null }),
    });

    expect(result.current.isFetching).toBe(false);
    expect(onError).not.toHaveBeenCalled();
  });

  it("should list the members again after a key rotation", async () => {
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    let stream = fakeStream("mock-root-id", "m/0'/16'/0'");
    const client = fakeKeyRingClient({ getStream: () => stream, listMembers });
    const { store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(1));

    stream = fakeStream("rotated-root", "m/0'/16'/1'");
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });

    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
  });

  it("should list the members again when only the stream path changes, as in a rotation", async () => {
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    let stream = fakeStream("mock-root-id", "m/0'/16'/0'");
    const client = fakeKeyRingClient({ getStream: () => stream, listMembers });
    const { store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(1));

    stream = fakeStream("mock-root-id", "m/0'/16'/1'");
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("mock-root-id")));
    });

    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
  });

  it("should not list the members again when only the member key changes", async () => {
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const { store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(1));
    const memberKeyBefore = store.getState().trustchain.memberCredentials;

    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();
    act(() => {
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
    });
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));

    expect(store.getState().trustchain.memberCredentials).not.toEqual(memberKeyBefore);
    expect(listMembers).toHaveBeenCalledTimes(1);
    expect(Object.keys(store.getState().ledgerSyncApi.queries)).toHaveLength(1);
  });

  it("should list the members again for another key tree", async () => {
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    let stream = fakeStream();
    const client = fakeKeyRingClient({ getStream: () => stream, listMembers });
    const { store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(1));

    stream = fakeStream("other-root");
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("other-root")));
    });

    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
  });

  it("should list the members again once a reset instance joins the same stream again", async () => {
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const { result, store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(1));

    act(() => {
      store.dispatch(resetKeyRingState());
    });
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(listMembers).toHaveBeenCalledTimes(1);

    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("mock-root-id")));
    });

    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
  });

  it("should share one request between two hooks across a key tree change", async () => {
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const { result, store } = renderLedgerSyncHook(() => ({
      first: useLedgerSyncMembers({ client, onError: jest.fn() }),
      second: useLedgerSyncMembers({ client, onError: jest.fn() }),
    }));
    await waitFor(() => expect(result.current.second.data).toBeDefined());

    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("mock-root-id")));
    });
    await waitFor(() => expect(result.current.first.isFetching).toBe(false));

    expect(listMembers).toHaveBeenCalledTimes(1);
    expect(Object.keys(store.getState().ledgerSyncApi.queries)).toHaveLength(1);
  });

  it.each([
    ["the window gets the focus", "focus"],
    ["the network comes back", "online"],
  ])("should list the members again when %s", async (_, event) => {
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const { store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(1));

    act(() => {
      window.dispatchEvent(new Event(event));
    });

    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
    unsubscribe();
  });

  it("should not retry a failure", async () => {
    const onError = jest.fn();
    const listMembers = jest.fn().mockRejectedValue(new KeyRingNotAllowedError());
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    renderLedgerSyncHook(() => useLedgerSyncMembers({ client, onError }));

    await waitFor(() => expect(onError).toHaveBeenCalled());
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(listMembers).toHaveBeenCalledTimes(1);
  });

  it("should keep the members it shows while the network stays down longer than the cache lifetime", async () => {
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const { result, store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(result.current.data).toEqual([member("member-1")]));
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    await act(() => jest.advanceTimersByTimeAsync(301_000));

    expect(result.current.data).toEqual([member("member-1")]);
    expect(result.current.isPending).toBe(false);
    expect(Object.keys(store.getState().ledgerSyncApi.queries)).toHaveLength(1);
    unsubscribe();
  });

  it("should keep the error it shows while the network stays down longer than the cache lifetime", async () => {
    const error = new KeyRingNotAllowedError();
    const client = fakeKeyRingClient({
      getStream: () => fakeStream(),
      listMembers: jest.fn().mockRejectedValue(error),
    });
    const { result, store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(result.current.error).toBe(error));
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    await act(() => jest.advanceTimersByTimeAsync(301_000));

    expect(result.current.error).toBe(error);
    expect(result.current.isError).toBe(true);
    unsubscribe();
  });

  it("should list the members through the new client once the client is rebuilt, also on focus", async () => {
    const stream = fakeStream();
    const listOld = jest.fn().mockResolvedValue([member("old")]);
    const listNew = jest.fn().mockResolvedValue([member("new")]);
    const oldClient = fakeKeyRingClient({ getStream: () => stream, listMembers: listOld });
    const newClient = fakeKeyRingClient({ getStream: () => stream, listMembers: listNew });
    const { result, store, rerender } = renderLedgerSyncHook(
      ({ client }) => useLedgerSyncMembers({ client, onError: jest.fn() }),
      { initialProps: { client: oldClient } },
    );
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(result.current.data).toEqual([member("old")]));

    rerender({ client: newClient });
    await waitFor(() => expect(result.current.data).toEqual([member("new")]));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });

    await waitFor(() => expect(listNew).toHaveBeenCalledTimes(2));
    expect(listOld).toHaveBeenCalledTimes(1);
    // One entry per client: the list of the old backend is not the one of the new.
    expect(Object.keys(store.getState().ledgerSyncApi.queries)).toHaveLength(2);
    unsubscribe();
  });

  it("should not show the members of the previous key tree while the new ones load", async () => {
    const otherMembers = deferred<ReturnType<typeof member>[]>();
    const listMembers = jest
      .fn()
      .mockResolvedValueOnce([member("old-tree")])
      .mockReturnValueOnce(otherMembers.promise);
    let stream = fakeStream();
    const client = fakeKeyRingClient({ getStream: () => stream, listMembers });
    const { result, store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    await waitFor(() => expect(result.current.data).toEqual([member("old-tree")]));

    stream = fakeStream("other-root");
    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("other-root")));
    });
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));

    expect(result.current.data).toBeUndefined();
    expect(result.current.isPending).toBe(true);
    expect(result.current.isLoading).toBe(true);
    otherMembers.resolve([member("new-tree")]);
    await waitFor(() => expect(result.current.data).toEqual([member("new-tree")]));
  });

  it("should stay fetched after the mount when a refetch starts offline after a failure", async () => {
    const failure = new KeyRingNotAllowedError();
    const listMembers = jest.fn().mockRejectedValue(failure);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const { result, store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    const unsubscribe = setupListeners(store.dispatch);
    await waitFor(() => expect(result.current.isFetchedAfterMount).toBe(true));
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    act(() => {
      void result.current.refetch();
    });
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(result.current).toMatchObject({
      data: undefined,
      error: failure,
      isFetching: false,
      isFetchedAfterMount: true,
    });
    unsubscribe();
  });

  it("should wait for the network to list the members", async () => {
    const listMembers = jest.fn().mockResolvedValue([member("member-1")]);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const { result, store } = renderLedgerSyncHook(
      () => useLedgerSyncMembers({ client, onError: jest.fn() }),
      { trustchain: mockKeyRingState({ trustchain: null }) },
    );
    const unsubscribe = setupListeners(store.dispatch);
    act(() => {
      window.dispatchEvent(new Event("offline"));
      store.dispatch(commitKeyRingTree(newTreeUpdate()));
    });

    await new Promise(resolve => setTimeout(resolve, 50));
    expect(listMembers).not.toHaveBeenCalled();
    expect(result.current.isFetching).toBe(false);

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await waitFor(() => expect(result.current.data).toEqual([member("member-1")]));
    unsubscribe();
  });

  describe("when a consumer mounts while a request is in flight", () => {
    it("should count its failure as fetched after the mount", async () => {
      const failure = new KeyRingNotAllowedError();
      const pending = deferred<ReturnType<typeof member>[]>();
      const listMembers = jest.fn().mockReturnValue(pending.promise);
      const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
      const { result: first, store } = renderLedgerSyncHook(() =>
        useLedgerSyncMembers({ client, onError: jest.fn() }),
      );
      await waitFor(() => expect(first.current.isFetching).toBe(true));

      const { result } = await mountLater(store, () =>
        useLedgerSyncMembers({ client, onError: jest.fn() }),
      );
      expect(result.current.isFetchedAfterMount).toBe(false);
      await act(async () => {
        pending.reject(failure);
      });

      await waitFor(() => expect(result.current.isFetchedAfterMount).toBe(true));
      expect(result.current).toMatchObject({ error: failure, isError: true, isPending: false });
      expect(listMembers).toHaveBeenCalledTimes(1);
    });

    it("should count its success as fetched after the mount", async () => {
      const pending = deferred<ReturnType<typeof member>[]>();
      const listMembers = jest.fn().mockReturnValue(pending.promise);
      const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
      const { result: first, store } = renderLedgerSyncHook(() =>
        useLedgerSyncMembers({ client, onError: jest.fn() }),
      );
      await waitFor(() => expect(first.current.isFetching).toBe(true));

      const { result } = await mountLater(store, () =>
        useLedgerSyncMembers({ client, onError: jest.fn() }),
      );
      expect(result.current.isFetchedAfterMount).toBe(false);
      await act(async () => {
        pending.resolve([member("member-1")]);
      });

      await waitFor(() => expect(result.current.isFetchedAfterMount).toBe(true));
      expect(result.current.data).toEqual([member("member-1")]);
    });
  });

  it("should not count a request that finished before the mount as fetched after it", async () => {
    const second = deferred<ReturnType<typeof member>[]>();
    const listMembers = jest
      .fn()
      .mockResolvedValueOnce([member("member-1")])
      .mockReturnValueOnce(second.promise);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const { result: first, store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    await waitFor(() => expect(first.current.isFetchedAfterMount).toBe(true));

    const { result } = await mountLater(store, () =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );

    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
    expect(result.current.isFetchedAfterMount).toBe(false);
    await act(async () => {
      second.resolve([member("member-2")]);
    });
    await waitFor(() => expect(result.current.isFetchedAfterMount).toBe(true));
  });

  it("should not count a cached completion as fetched after the mount, whatever the clock says", async () => {
    const second = deferred<ReturnType<typeof member>[]>();
    const listMembers = jest
      .fn()
      .mockResolvedValueOnce([member("member-1")])
      .mockReturnValueOnce(second.promise);
    const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
    const { result: first, store } = renderLedgerSyncHook(() =>
      useLedgerSyncMembers({ client, onError: jest.fn() }),
    );
    await waitFor(() => expect(first.current.isFetchedAfterMount).toBe(true));
    // The clock stands still: nothing orders the completion before the second mount but its id.
    jest.spyOn(Date, "now").mockReturnValue(Date.now());

    const { result } = renderHook(() => useLedgerSyncMembers({ client, onError: jest.fn() }), {
      wrapper: ({ children }: Readonly<{ children: ReactNode }>) =>
        createElement(Provider, { store } as ComponentProps<typeof Provider>, children),
    });

    expect(result.current.isFetchedAfterMount).toBe(false);
    await waitFor(() => expect(listMembers).toHaveBeenCalledTimes(2));
    expect(result.current.isFetchedAfterMount).toBe(false);
    await act(async () => {
      second.resolve([member("member-2")]);
    });
    await waitFor(() => expect(result.current.isFetchedAfterMount).toBe(true));
  });

  describe("onError", () => {
    it("should run once for a failing request, whatever the number of renders", async () => {
      const failure = new KeyRingNotAllowedError();
      const client = fakeKeyRingClient({
        getStream: () => fakeStream(),
        listMembers: jest.fn().mockRejectedValue(failure),
      });
      const onError = jest.fn();
      const { result, rerender } = renderLedgerSyncHook(
        ({ tick }) => {
          void tick;
          // A new function on each render, as the apps pass it.
          return useLedgerSyncMembers({ client, onError: error => onError(error) });
        },
        { initialProps: { tick: 0 } },
      );
      await waitFor(() => expect(result.current.isError).toBe(true));

      rerender({ tick: 1 });
      rerender({ tick: 2 });
      await act(() => new Promise(resolve => setTimeout(resolve, 50)));

      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError).toHaveBeenCalledWith(failure);
    });

    it("should run again for each new failing request", async () => {
      const listMembers = jest
        .fn()
        .mockRejectedValueOnce(new KeyRingNotAllowedError())
        .mockRejectedValueOnce(new KeyRingNotAllowedError());
      const client = fakeKeyRingClient({ getStream: () => fakeStream(), listMembers });
      const onError = jest.fn();
      const { result } = renderLedgerSyncHook(() => useLedgerSyncMembers({ client, onError }));
      await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));

      await act(() => result.current.refetch());

      await waitFor(() => expect(onError).toHaveBeenCalledTimes(2));
    });

    it("should run again when a new request fails with the same Error object", async () => {
      const failure = new KeyRingNotAllowedError();
      const client = fakeKeyRingClient({
        getStream: () => fakeStream(),
        listMembers: jest.fn().mockRejectedValue(failure),
      });
      const onError = jest.fn();
      const { result } = renderLedgerSyncHook(() => useLedgerSyncMembers({ client, onError }));
      await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));

      await act(() => result.current.refetch());

      await waitFor(() => expect(onError).toHaveBeenCalledTimes(2));
      expect(onError).toHaveBeenLastCalledWith(failure);
    });

    it("should run for the failure of a thrown error as well, once", async () => {
      const client = fakeKeyRingClient({
        getStream: () => fakeStream(),
        listMembers: jest.fn(() => {
          throw new KeyRingNotAllowedError();
        }),
      });
      const onError = jest.fn();
      const { result, rerender } = renderLedgerSyncHook(() =>
        useLedgerSyncMembers({ client, onError }),
      );
      await waitFor(() => expect(result.current.isError).toBe(true));

      rerender();
      await act(() => new Promise(resolve => setTimeout(resolve, 20)));

      expect(onError).toHaveBeenCalledTimes(1);
    });

    it("should call the latest onError, not the one of the render that started the request", async () => {
      const failure = deferred<never>();
      const client = fakeKeyRingClient({
        getStream: () => fakeStream(),
        listMembers: jest.fn(() => failure.promise),
      });
      const first = jest.fn();
      const latest = jest.fn();
      const { rerender } = renderLedgerSyncHook(
        ({ onError }) => useLedgerSyncMembers({ client, onError }),
        { initialProps: { onError: first } },
      );
      rerender({ onError: latest });

      await act(async () => {
        failure.reject(new KeyRingNotAllowedError());
      });

      await waitFor(() => expect(latest).toHaveBeenCalledTimes(1));
      expect(first).not.toHaveBeenCalled();
    });
  });

  describe("when the client is replaced while a request is held", () => {
    it.each([
      [
        "success",
        (held: ReturnType<typeof deferred<never>>) => held.resolve([member("old")] as never),
      ],
      [
        "failure",
        (held: ReturnType<typeof deferred<never>>) => held.reject(new KeyRingNotAllowedError()),
      ],
    ])("should show nothing of the late %s of the old client", async (_name, settle) => {
      const held = deferred<never>();
      const oldClient = fakeKeyRingClient({
        getStream: () => fakeStream(),
        listMembers: jest.fn(() => held.promise),
      });
      const newClient = fakeKeyRingClient({
        getStream: () => fakeStream(),
        listMembers: jest.fn().mockResolvedValue([member("new")]),
      });
      const onError = jest.fn();
      const { result, rerender } = renderLedgerSyncHook(
        ({ client }) => useLedgerSyncMembers({ client, onError }),
        { initialProps: { client: oldClient } },
      );
      await waitFor(() => expect(result.current.isFetching).toBe(true));

      rerender({ client: newClient });
      await waitFor(() => expect(result.current.data).toEqual([member("new")]));
      await act(async () => {
        settle(held);
      });

      expect(result.current.data).toEqual([member("new")]);
      expect(result.current.isError).toBe(false);
      expect(onError).not.toHaveBeenCalled();
    });
  });
});
