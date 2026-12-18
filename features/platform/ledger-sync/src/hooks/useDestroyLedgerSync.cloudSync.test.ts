/**
 * @jest-environment jsdom
 * @jest-environment-options {"customExportConditions": [""]}
 */
import { useMemo } from "react";
import { act, waitFor } from "@testing-library/react";
import { useStore } from "react-redux";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { KeyRingTreeIdSchema, selectIsKeyRingMember } from "@domain/entity-key-ring";
import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import {
  commitKeyRingMemberKey,
  commitKeyRingTree,
  resetKeyRingState,
  type KeyRingSession,
  type KeyRingStream,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { useKeyRingCloudSync } from "@features/platform-wallet-sync";
import { LedgerSyncDestroyPartialError } from "../errors";
import type { LedgerSyncDestroyOutcome } from "../types";
import { deferred, mockEnvironmentKeyRingClient, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useDestroyLedgerSync } from "./useDestroyLedgerSync";

const BASE = "http://cloudsync.destroy";
const deletions: string[] = [];
let holdDeletion: Promise<void> | null = null;
const server = setupServer(
  http.delete(`${BASE}/atomic/v1/:slug`, async ({ request }) => {
    deletions.push(new URL(request.url).searchParams.get("id") ?? "");
    await holdDeletion;
    return new HttpResponse(null, { status: 204 });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  deletions.length = 0;
  holdDeletion = null;
});

const stream: KeyRingStream = {
  ref: { treeId: KeyRingTreeIdSchema.parse("mock-root-id"), streamPath: "m/0'/16'/0'" },
  withAuth: run => run({ accessToken: "token", permissions: {} } as never),
  encrypt: () => Promise.reject(new Error("not used")),
  decrypt: () => Promise.reject(new Error("not used")),
};

type Document = Record<string, unknown>;
type RootState = ReturnType<ReturnType<typeof useStore>["getState"]> & {
  walletSync: { walletSyncState: { data: Document | null; version: number } };
};

// The Cloud Sync adapter of the apps (`useKeyRingCloudSync`, so its `saveNewUpdate` too), on the
// wallet sync slice of the store, with the Cloud Sync backend answered by MSW.
function useRealDestroy() {
  const store = useStore<RootState>();
  const ports = useMemo(
    () => ({
      apiBaseUrl: BASE,
      walletsync: {} as never,
      getState: () => store.getState(),
      latestDistantStateSelector: (state: RootState) => state.walletSync.walletSyncState.data,
      latestDistantVersionSelector: (state: RootState) => state.walletSync.walletSyncState.version,
      localStateSelector: () => ({}),
      saveUpdate: async (data: Document | null, version: number) => {
        store.dispatch(walletSyncUpdate({ data, version }));
      },
    }),
    [store],
  );
  const cloudSync = useKeyRingCloudSync<RootState, object, never, never, Document>(ports as never);
  const leaveTree = useMemo(
    () => jest.fn(async (_session: KeyRingSession) => ({ treeDestroyed: true })),
    [],
  );
  const client = useMemo(
    () => fakeKeyRingClient({ getStream: () => stream, destroy: leaveTree }),
    [leaveTree],
  );
  return { ...useDestroyLedgerSync({ client, cloudSync }), leaveTree };
}

function render() {
  const rendered = renderLedgerSyncHook(useRealDestroy);
  act(() => {
    rendered.store.dispatch(walletSyncUpdate({ data: { accounts: ["old"] }, version: 2 }));
  });
  return rendered;
}

function walletDocument(store: ReturnType<typeof render>["store"]) {
  return store.getState().walletSync.walletSyncState;
}

describe("useDestroyLedgerSync with the Cloud Sync adapter of the apps", () => {
  it("should delete the document on the server and empty the local one", async () => {
    const { result, store } = render();

    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      outcome = await result.current.destroy();
    });

    expect(outcome).toEqual({ type: "destroyed", treeDestroyed: true });
    expect(deletions).toEqual(["mock-root-id"]);
    expect(walletDocument(store)).toEqual({ data: null, version: 0 });
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
  });

  it("should keep the wallet document of a key ring that replaced the one being deleted", async () => {
    const release = deferred<void>();
    holdDeletion = release.promise;
    const { result, store } = render();
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();

    let destroyed: Promise<LedgerSyncDestroyOutcome> = Promise.resolve({ type: "local-reset" });
    act(() => {
      destroyed = result.current.destroy();
    });
    await waitFor(() => expect(deletions).toEqual(["mock-root-id"]));
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
      store.dispatch(commitKeyRingTree(newTreeUpdate("joined-again-root")));
      store.dispatch(walletSyncUpdate({ data: { accounts: ["new"] }, version: 9 }));
    });
    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      release.resolve();
      outcome = await destroyed;
    });

    expect(outcome).toEqual({ type: "superseded", backupDeleted: true });
    expect(deletions).toEqual(["mock-root-id"]);
    expect(walletDocument(store)).toEqual({ data: { accounts: ["new"] }, version: 9 });
    expect(selectIsKeyRingMember(store.getState())).toBe(true);
  });

  it("should delete the Cloud Sync data again on a retry, then leave the key tree", async () => {
    const { result, store } = render();
    result.current.leaveTree.mockRejectedValueOnce(new Error("leaving failed"));

    let failure: unknown;
    await act(async () => {
      failure = await result.current.destroy().catch((error: unknown) => error);
    });

    expect(failure).toBeInstanceOf(LedgerSyncDestroyPartialError);
    expect(deletions).toEqual(["mock-root-id"]);
    expect(walletDocument(store)).toEqual({ data: null, version: 0 });
    expect(selectIsKeyRingMember(store.getState())).toBe(true);

    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      outcome = await result.current.destroy();
    });

    expect(outcome).toEqual({ type: "destroyed", treeDestroyed: true });
    expect(deletions).toEqual(["mock-root-id", "mock-root-id"]);
    expect(result.current.leaveTree).toHaveBeenCalledTimes(2);
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
  });

  it("should delete the Cloud Sync data again when a watch cycle uploaded it between the attempts", async () => {
    const { result, store } = render();
    result.current.leaveTree.mockRejectedValueOnce(new Error("leaving failed"));
    await act(async () => {
      await result.current.destroy().catch(() => undefined);
    });
    expect(deletions).toEqual(["mock-root-id"]);

    // What the watcher saves once it pushed the local wallet again.
    act(() => {
      store.dispatch(walletSyncUpdate({ data: { accounts: ["re-uploaded"] }, version: 1 }));
    });
    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      outcome = await result.current.destroy();
    });

    expect(outcome).toEqual({ type: "destroyed", treeDestroyed: true });
    expect(deletions).toEqual(["mock-root-id", "mock-root-id"]);
    expect(result.current.leaveTree).toHaveBeenCalledTimes(2);
    expect(walletDocument(store)).toEqual({ data: null, version: 0 });
  });

  it("should count a Cloud Sync document that is already gone as deleted, then leave the key tree", async () => {
    server.use(
      http.delete(`${BASE}/atomic/v1/:slug`, () => HttpResponse.json({}, { status: 404 })),
    );
    const { result, store } = render();

    let outcome: LedgerSyncDestroyOutcome | undefined;
    await act(async () => {
      outcome = await result.current.destroy();
    });

    expect(outcome).toEqual({ type: "destroyed", treeDestroyed: true });
    expect(result.current.leaveTree).toHaveBeenCalledTimes(1);
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
  });

  it("should leave nothing local changed when the server refuses the deletion", async () => {
    server.use(
      http.delete(`${BASE}/atomic/v1/:slug`, () => new HttpResponse(null, { status: 500 })),
    );
    const { result, store } = render();

    await act(async () => {
      await expect(result.current.destroy()).rejects.toBeDefined();
    });

    expect(walletDocument(store)).toEqual({ data: { accounts: ["old"] }, version: 2 });
    expect(result.current.leaveTree).not.toHaveBeenCalled();
    expect(selectIsKeyRingMember(store.getState())).toBe(true);
  });
});
