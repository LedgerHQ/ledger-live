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
  KeyRingMemberRemovedError,
  KeyRingNetworkError,
  KeyRingNotAllowedError,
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
};

function deferred() {
  const held: { release: () => void; promise: Promise<void> } = {
    release: () => undefined,
    promise: Promise.resolve(),
  };
  held.promise = new Promise<void>(resolve => {
    held.release = resolve;
  });
  return held;
}

function setup(
  pull: KeyRingCloudSync<Doc>["pull"],
  {
    feature: initialFeature = ENABLED,
    notifications,
    onRefreshNeeded: refresh,
    saveUpdate: save = saveUpdate,
  }: SetupOptions = {},
) {
  const dispatched: unknown[] = [];
  const extra = keyRingRuntimeExtra({
    getState: () => ({ trustchain: { trustchain: null, memberCredentials: null } }),
  });
  function dispatch(action: unknown): unknown {
    if (typeof action === "function") return action(dispatch, getState, extra);
    dispatched.push(action);
    return action;
  }
  const getStream = jest.fn((_session: KeyRingSession) => fakeStream());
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
  it("resets the key ring and the saved document when the key ring reports not-allowed", async () => {
    const { hook, dispatched } = setup(async () => {
      throw new KeyRingNotAllowedError();
    });

    await waitFor(() => expect(dispatched).toHaveLength(2));
    expect(dispatched[0]).toMatchObject({ type: "trustchain/keyRingReset" });
    expect(dispatched[1]).toEqual({
      type: "walletSync/walletSyncUpdate",
      payload: { data: null, version: 0 },
    });
    expect(hook.result.current.walletSyncError).toBeInstanceOf(KeyRingNotAllowedError);
    hook.unmount();
  });

  it("asks for a refresh, not a reset, when the key ring reports member-removed", async () => {
    const { hook, dispatched, onRefreshNeeded, firstSession } = setup(async () => {
      throw new KeyRingMemberRemovedError();
    });

    await waitFor(() => expect(onRefreshNeeded).toHaveBeenCalledWith(firstSession));
    expect(dispatched).toEqual([]);
    expect(hook.result.current.walletSyncError).toBeNull();
    hook.unmount();
  });

  describe("an error of the notification stream", () => {
    it.each([
      ["not-allowed", new KeyRingNotAllowedError()],
      ["member-removed", new KeyRingMemberRemovedError()],
    ])("resets Ledger Sync on %s", async (_category, error) => {
      const notifications = new Subject<number>();
      const { hook, dispatched } = setup(async () => undefined, {
        feature: NOTIFIED,
        notifications,
      });

      act(() => notifications.error(error));

      await waitFor(() => expect(dispatched).toHaveLength(2));
      expect(dispatched[0]).toMatchObject({ type: "trustchain/keyRingReset" });
      expect(dispatched[1]).toEqual({
        type: "walletSync/walletSyncUpdate",
        payload: { data: null, version: 0 },
      });
      await waitFor(() => expect(hook.result.current.walletSyncError).toBe(error));
      hook.unmount();
    });

    it("reports a network error without resetting", async () => {
      const notifications = new Subject<number>();
      const { hook, dispatched } = setup(async () => undefined, {
        feature: NOTIFIED,
        notifications,
      });
      const error = new KeyRingNetworkError();

      act(() => notifications.error(error));

      await waitFor(() => expect(hook.result.current.walletSyncError).toBe(error));
      expect(dispatched).toEqual([]);
      hook.unmount();
    });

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

      // A pull that would save an old document once its response arrives, as the SDK does.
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
