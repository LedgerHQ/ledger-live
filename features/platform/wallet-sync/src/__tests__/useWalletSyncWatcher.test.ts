/**
 * @jest-environment jsdom
 */
import "./jsdomEncoding";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Subject, throwError, type Observable } from "rxjs";
import { z } from "zod";
import type { CloudSyncDataManager } from "@shared/cloud-sync-module";
import {
  keyRingRuntimeExtra,
  KeyRingError,
  KeyRingMemberRemovedError,
  KeyRingNetworkError,
  KeyRingNotAllowedError,
  KeyRingOutdatedError,
  selectKeyRingSession,
  type KeyRingSession,
  type KeyRingStream,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { makeSaveNewUpdate } from "../incrementalUpdates";
import type { KeyRingCloudSync } from "../cloudSync/keyRingCloudSync";
import { useWalletSyncWatcher, type WalletSyncFeature } from "../hooks/useWalletSyncWatcher";

const schema = z.object({ value: z.string() });
type Doc = z.infer<typeof schema>;
type State = { local: { value: string }; distant: { data: Doc | null; version: number } };

const STATE: State = { local: { value: "same" }, distant: { data: { value: "same" }, version: 1 } };
const ENABLED: WalletSyncFeature = {
  enabled: true,
  params: { watchConfig: { initialTimeout: 1 } },
};

const NOTIFIED: WalletSyncFeature = {
  enabled: true,
  params: { watchConfig: { initialTimeout: 60000, notificationsEnabled: true } },
};

const REFRESHABLE: WalletSyncFeature = {
  enabled: true,
  params: { watchConfig: { initialTimeout: 1, userIntentDebounce: 1 } },
};

const walletsync: CloudSyncDataManager<State["local"], string, typeof schema> = {
  schema,
  diffLocalToDistant: (local, latest) => ({
    hasChanges: local.value !== latest?.value,
    nextState: { value: local.value },
  }),
  resolveIncrementalUpdate: async () => ({ hasChanges: false }),
  applyUpdate: local => local,
};

function getState() {
  return STATE;
}
function localStateSelector(state: State) {
  return state.local;
}
function latestDistantStateSelector(state: State) {
  return state.distant.data;
}
function latestWalletStateSelector(state: State) {
  return state.distant;
}
async function saveUpdate() {}

// A member instance: a member key and the key tree it joined. A new object is a new session.
function memberState() {
  return {
    trustchain: {
      rootId: KeyRingTreeIdSchema.parse("root-id"),
      walletSyncEncryptionKey: "key",
      applicationPath: "m/0'/16'/0'",
    },
    memberCredentials: { pubkey: `02${"a".repeat(64)}`, privatekey: "b".repeat(64) },
  };
}

function fakeStream(): KeyRingStream {
  return {
    ref: { treeId: KeyRingTreeIdSchema.parse("root-id"), streamPath: "m/0'/16'/0'" },
    withAuth: async job => job({ accessToken: "token" }),
    encrypt: async data => data,
    decrypt: async data => data,
  };
}

type SetupOptions = {
  feature?: WalletSyncFeature;
  notifications?: Observable<number>;
  onRefreshNeeded?: () => Promise<void>;
  saveUpdate?: typeof saveUpdate;
  dispatched?: unknown[];
};

function deferred() {
  const held: { release: () => void; fail: (error: Error) => void; promise: Promise<void> } = {
    release: () => undefined,
    fail: () => undefined,
    promise: Promise.resolve(),
  };
  held.promise = new Promise<void>((resolve, reject) => {
    held.release = resolve;
    held.fail = reject;
  });
  return held;
}

function savingPull(saveUpdateOfLoop: typeof saveUpdate, holdMerge?: Promise<void>) {
  const saveNewUpdate = makeSaveNewUpdate({
    walletsync: {
      ...walletsync,
      resolveIncrementalUpdate: async () => {
        await holdMerge;
        return { hasChanges: true, update: "merged" };
      },
    },
    getState,
    latestDistantStateSelector,
    latestDistantVersionSelector: state => state.distant.version,
    localStateSelector,
    saveUpdate: saveUpdateOfLoop,
  });
  return (held: Promise<void>): KeyRingCloudSync<Doc>["pull"] =>
    async (_stream, options) => {
      await held;
      await saveNewUpdate(
        { type: "new-data", data: { value: "old document" }, version: 9 },
        options,
      );
    };
}

function firstPullOf(cloudSync: KeyRingCloudSync<Doc>): Promise<void> {
  return jest.mocked(cloudSync.pull).mock.results[0].value;
}

const RESET_SESSION = selectKeyRingSession({
  trustchain: { trustchain: null, memberCredentials: null },
});

function setup(
  pull: KeyRingCloudSync<Doc>["pull"],
  {
    feature: initialFeature = ENABLED,
    notifications,
    onRefreshNeeded: refresh,
    saveUpdate: save = saveUpdate,
    dispatched = [],
  }: SetupOptions = {},
) {
  const extra = keyRingRuntimeExtra({
    getState: () => ({ trustchain: { trustchain: null, memberCredentials: null } }),
  });
  function dispatch(action: unknown): unknown {
    if (typeof action === "function") return action(dispatch, getState, extra);
    dispatched.push(action);
    return action;
  }
  const getStream = jest.fn((_session: KeyRingSession): KeyRingStream | null => fakeStream());
  const keyRing = fakeKeyRingClient({ getStream });
  const cloudSync: KeyRingCloudSync<Doc> = {
    pull: jest.fn(pull),
    push: jest.fn(async () => undefined),
    destroy: jest.fn(async () => undefined),
    listenNotifications: jest.fn(() => notifications ?? new Subject<number>()),
  };
  const onRefreshNeeded = jest.fn(refresh ?? (async () => undefined));
  const firstSession = selectKeyRingSession({ trustchain: memberState() });

  const hook = renderHook(
    ({
      session,
      walletSyncFeature,
    }: {
      session: KeyRingSession;
      walletSyncFeature: WalletSyncFeature;
    }) =>
      useWalletSyncWatcher({
        walletSyncFeature,
        keyRing,
        session,
        cloudSync,
        walletsync,
        getState,
        dispatch,
        localStateSelector,
        latestDistantStateSelector,
        latestWalletStateSelector,
        saveUpdate: save,
        onRefreshNeeded,
      }),
    { initialProps: { session: firstSession, walletSyncFeature: initialFeature } },
  );
  return { hook, dispatched, getStream, cloudSync, onRefreshNeeded, firstSession };
}

describe("useWalletSyncWatcher", () => {
  describe.each([
    ["a polling cycle", "poll"],
    ["the notification stream", "notification"],
  ] as const)("an error of %s", (_origin, origin) => {
    function failWith(error: Error, options: SetupOptions = {}) {
      if (origin === "poll") {
        return setup(async () => {
          throw error;
        }, options);
      }
      const notifications = new Subject<number>();
      const result = setup(async () => undefined, { ...options, feature: NOTIFIED, notifications });
      act(() => notifications.error(error));
      return result;
    }

    it.each([
      ["member-removed", new KeyRingMemberRemovedError()],
      ["outdated", new KeyRingOutdatedError()],
    ])("asks for a refresh on %s, without a reset or a report", async (_category, error) => {
      const { hook, dispatched, onRefreshNeeded, firstSession } = failWith(error);

      await waitFor(() => expect(onRefreshNeeded).toHaveBeenCalledWith(firstSession));
      expect(dispatched).toEqual([]);
      expect(hook.result.current.walletSyncError).toBeNull();
      hook.unmount();
    });

    it("resets the key ring and the saved document on not-allowed, with no refresh", async () => {
      const error = new KeyRingNotAllowedError();
      const { hook, dispatched, onRefreshNeeded } = failWith(error);

      await waitFor(() => expect(dispatched).toHaveLength(2));
      expect(dispatched[0]).toMatchObject({ type: "trustchain/keyRingReset" });
      expect(dispatched[1]).toEqual({
        type: "walletSync/walletSyncUpdate",
        payload: { data: null, version: 0 },
      });
      await waitFor(() => expect(hook.result.current.walletSyncError).toBe(error));
      expect(onRefreshNeeded).not.toHaveBeenCalled();
      hook.unmount();
    });

    it.each([
      ["not-member", new KeyRingError("not-member")],
      ["network", new KeyRingNetworkError()],
      ["an unclassified error", new Error("boom")],
    ])("reports %s, with no refresh and no reset", async (_category, error) => {
      const { hook, dispatched, onRefreshNeeded } = failWith(error);

      await waitFor(() => expect(hook.result.current.walletSyncError).toBe(error));
      expect(dispatched).toEqual([]);
      expect(onRefreshNeeded).not.toHaveBeenCalled();
      hook.unmount();
    });

    it("tries the refresh before it resets, when the refresh finds this instance removed", async () => {
      const dispatched: unknown[] = [];
      let dispatchedWhenRefreshStarted: unknown[] | undefined;
      const { hook } = failWith(new KeyRingMemberRemovedError(), {
        dispatched,
        onRefreshNeeded: async () => {
          dispatchedWhenRefreshStarted = [...dispatched];
          throw new KeyRingMemberRemovedError();
        },
      });

      await waitFor(() => expect(dispatched).toHaveLength(2));
      expect(dispatchedWhenRefreshStarted).toEqual([]);
      expect(dispatched[0]).toMatchObject({ type: "trustchain/keyRingReset" });
      hook.unmount();
    });
  });

  describe("an error of the notification stream", () => {
    it("stops the cycle in flight before it resets, so its response saves nothing", async () => {
      const notifications = new Subject<number>();
      const { hook, dispatched, cloudSync } = setup(
        async () => new Promise<void>(() => undefined),
        {
          feature: {
            enabled: true,
            params: { watchConfig: { initialTimeout: 1, notificationsEnabled: true } },
          },
          notifications,
        },
      );
      await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(1));
      const [, options] = jest.mocked(cloudSync.pull).mock.calls[0];
      expect(options?.signal?.aborted).toBe(false);

      act(() => notifications.error(new KeyRingNotAllowedError()));

      expect(options?.signal?.aborted).toBe(true);
      await waitFor(() => expect(dispatched).toHaveLength(2));
      hook.unmount();
    });

    describe("with a response in flight", () => {
      const NOTIFIED_NOW: WalletSyncFeature = {
        enabled: true,
        params: { watchConfig: { initialTimeout: 1, notificationsEnabled: true } },
      };

      function holdingPull(held: ReturnType<typeof deferred>, saveUpdateOfLoop: typeof saveUpdate) {
        const saveNewUpdate = makeSaveNewUpdate({
          walletsync,
          getState,
          latestDistantStateSelector,
          latestDistantVersionSelector: state => state.distant.version,
          localStateSelector,
          saveUpdate: saveUpdateOfLoop,
        });
        const pull: KeyRingCloudSync<Doc>["pull"] = async (_stream, options) => {
          await held.promise;
          await saveNewUpdate(
            { type: "new-data", data: { value: "old document" }, version: 9 },
            options,
          );
        };
        return pull;
      }

      it("keeps walletSyncState at its reset value when the response arrives after the reset", async () => {
        const notifications = new Subject<number>();
        const held = deferred();
        const saveUpdateOfLoop = jest.fn(async () => undefined);
        const { hook, dispatched, cloudSync } = setup(holdingPull(held, saveUpdateOfLoop), {
          feature: NOTIFIED_NOW,
          notifications,
          saveUpdate: saveUpdateOfLoop,
        });
        await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(1));

        act(() => notifications.error(new KeyRingNotAllowedError()));
        await waitFor(() => expect(dispatched).toHaveLength(2));
        held.release();
        await new Promise(resolve => setTimeout(resolve, 20));

        expect(saveUpdateOfLoop).not.toHaveBeenCalled();
        expect(dispatched.at(-1)).toEqual({
          type: "walletSync/walletSyncUpdate",
          payload: { data: null, version: 0 },
        });
        hook.unmount();
      });

      it("saves the same response when no reset happened", async () => {
        const held = deferred();
        const saveUpdateOfLoop = jest.fn(async () => undefined);
        const { hook, cloudSync } = setup(holdingPull(held, saveUpdateOfLoop), {
          feature: NOTIFIED_NOW,
          saveUpdate: saveUpdateOfLoop,
        });
        await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(1));

        held.release();

        await waitFor(() =>
          expect(saveUpdateOfLoop).toHaveBeenCalledWith({ value: "old document" }, 9, null),
        );
        hook.unmount();
      });

      it("runs no cycle after a notification stream that fails at once with not-allowed", async () => {
        const { hook, dispatched, cloudSync } = setup(async () => undefined, {
          feature: NOTIFIED_NOW,
          notifications: throwError(() => new KeyRingNotAllowedError()),
        });

        await waitFor(() => expect(dispatched).toHaveLength(2));
        await new Promise(resolve => setTimeout(resolve, 30));

        expect(dispatched[0]).toMatchObject({ type: "trustchain/keyRingReset" });
        expect(cloudSync.pull).not.toHaveBeenCalled();
        hook.unmount();
      });
    });
  });

  describe("a refresh that fails", () => {
    it.each([
      ["not-allowed", new KeyRingNotAllowedError()],
      ["member-removed", new KeyRingMemberRemovedError()],
    ])("resets Ledger Sync when the refresh fails with %s", async (_category, error) => {
      const { hook, dispatched } = setup(
        async () => {
          throw new KeyRingMemberRemovedError();
        },
        { onRefreshNeeded: async () => Promise.reject(error) },
      );

      await waitFor(() => expect(dispatched).toHaveLength(2));
      expect(dispatched[0]).toMatchObject({ type: "trustchain/keyRingReset" });
      expect(hook.result.current.walletSyncError).toBe(error);
      hook.unmount();
    });

    it("reports a network failure of the refresh without resetting", async () => {
      const error = new KeyRingNetworkError();
      const { hook, dispatched, onRefreshNeeded } = setup(
        async () => {
          throw new KeyRingMemberRemovedError();
        },
        { onRefreshNeeded: async () => Promise.reject(error) },
      );

      await waitFor(() => expect(hook.result.current.walletSyncError).toBe(error));
      expect(onRefreshNeeded).toHaveBeenCalledTimes(1);
      expect(dispatched).toEqual([]);
      hook.unmount();
    });
  });

  describe("a stopped loop", () => {
    it.each([
      ["the pull", "pull"],
      ["the incremental merge", "merge"],
    ] as const)(
      "saves nothing when a backup deletion resets the session while %s is pending",
      async (_label, held) => {
        const response = deferred();
        const merge = deferred();
        const saveUpdateOfLoop = jest.fn(async () => undefined);
        const pull = savingPull(
          saveUpdateOfLoop,
          merge.promise,
        )(held === "pull" ? response.promise : Promise.resolve());
        if (held === "pull") merge.release();
        const { hook, cloudSync, getStream, firstSession } = setup(pull, {
          saveUpdate: saveUpdateOfLoop,
        });
        getStream.mockImplementation(session => (session === firstSession ? fakeStream() : null));
        await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(1));

        hook.rerender({ session: RESET_SESSION, walletSyncFeature: ENABLED });
        response.release();
        merge.release();
        await act(() => firstPullOf(cloudSync));

        expect(saveUpdateOfLoop).not.toHaveBeenCalled();
        expect(cloudSync.pull).toHaveBeenCalledTimes(1);
        hook.unmount();
      },
    );

    it("saves the response of the new session's loop only, when a new stream replaced the old", async () => {
      const response = deferred();
      const saveUpdateOfLoop = jest.fn(async () => undefined);
      const pull = savingPull(saveUpdateOfLoop)(response.promise);
      const { hook, cloudSync } = setup(pull, { saveUpdate: saveUpdateOfLoop });
      await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(1));

      hook.rerender({
        session: selectKeyRingSession({ trustchain: memberState() }),
        walletSyncFeature: ENABLED,
      });
      await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(2));
      response.release();
      await act(() => firstPullOf(cloudSync));
      await act(() => jest.mocked(cloudSync.pull).mock.results[1].value);

      expect(saveUpdateOfLoop).toHaveBeenCalledTimes(1);
      hook.unmount();
    });

    it.each([
      ["succeeds", (refresh: ReturnType<typeof deferred>) => refresh.release()],
      ["fails", (refresh: ReturnType<typeof deferred>) => refresh.fail(new KeyRingNetworkError())],
    ])(
      "runs no cycle beside a refresh, and reports nothing of a refresh that %s after a reset",
      async (_outcome, settle) => {
        const refresh = deferred();
        const notifications = new Subject<number>();
        const { hook, cloudSync, getStream, firstSession, onRefreshNeeded } = setup(
          async () => {
            throw new KeyRingMemberRemovedError();
          },
          {
            feature: {
              enabled: true,
              params: { watchConfig: { initialTimeout: 1, notificationsEnabled: true } },
            },
            notifications,
            onRefreshNeeded: () => refresh.promise,
          },
        );
        getStream.mockImplementation(session => (session === firstSession ? fakeStream() : null));
        await waitFor(() => expect(onRefreshNeeded).toHaveBeenCalledTimes(1));

        act(() => notifications.next(1));
        expect(cloudSync.pull).toHaveBeenCalledTimes(1);

        hook.rerender({ session: RESET_SESSION, walletSyncFeature: ENABLED });
        await act(async () => {
          settle(refresh);
          await refresh.promise.catch(() => undefined);
        });

        expect(hook.result.current.walletSyncError).toBeNull();
        expect(cloudSync.pull).toHaveBeenCalledTimes(1);
        hook.unmount();
      },
    );
  });

  it("stops the loop when the flag is turned off", async () => {
    const { hook, cloudSync, firstSession } = setup(async () => undefined);
    await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(1));

    hook.rerender({ session: firstSession, walletSyncFeature: { enabled: false } });
    hook.result.current.onUserRefresh();

    await waitFor(() => expect(hook.result.current.visualPending).toBe(false));
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(cloudSync.pull).toHaveBeenCalledTimes(1);
    hook.unmount();
  });

  it("restarts the loop on the stream of a new session", async () => {
    const { hook, cloudSync, getStream } = setup(async () => undefined);
    await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(1));

    const nextSession = selectKeyRingSession({ trustchain: memberState() });
    hook.rerender({ session: nextSession, walletSyncFeature: ENABLED });

    await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(2));
    expect(getStream).toHaveBeenLastCalledWith(nextSession);
    hook.unmount();
  });

  it("keeps the same refresh callback across restarts", async () => {
    const { hook, cloudSync } = setup(async () => undefined);
    const firstRefresh = hook.result.current.onUserRefresh;
    await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(1));

    hook.rerender({
      session: selectKeyRingSession({ trustchain: memberState() }),
      walletSyncFeature: ENABLED,
    });
    await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(hook.result.current.visualPending).toBe(false));

    expect(hook.result.current.onUserRefresh).toBe(firstRefresh);
    hook.unmount();
  });

  it("runs a manual refresh on the loop of the new session only", async () => {
    const { hook, cloudSync } = setup(async () => undefined, { feature: REFRESHABLE });
    await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(1));
    const refreshBeforeRestart = hook.result.current.onUserRefresh;

    hook.rerender({
      session: selectKeyRingSession({ trustchain: memberState() }),
      walletSyncFeature: REFRESHABLE,
    });
    await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(2));

    refreshBeforeRestart();
    await waitFor(() => expect(cloudSync.pull).toHaveBeenCalledTimes(3));
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(cloudSync.pull).toHaveBeenCalledTimes(3);
    hook.unmount();
  });

  it("does nothing on a manual refresh while the flag is off", async () => {
    const { hook, cloudSync } = setup(async () => undefined, { feature: { enabled: false } });
    await waitFor(() => expect(hook.result.current.visualPending).toBe(false));

    hook.result.current.onUserRefresh();

    await new Promise(resolve => setTimeout(resolve, 20));
    expect(cloudSync.pull).not.toHaveBeenCalled();
    hook.unmount();
  });
});
