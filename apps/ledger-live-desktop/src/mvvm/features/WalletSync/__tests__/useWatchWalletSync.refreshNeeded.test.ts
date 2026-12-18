import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import {
  selectKeyRingSession,
  toKeyRingError,
  type KeyRingClient,
  type KeyRingSession,
} from "@features/platform-key-ring";
import { fakeKeyRingClient, keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { useWalletSyncWatcher } from "@features/platform-wallet-sync";
import { track } from "@shared/analytics";
import { act, renderHook } from "tests/testSetup";
import { useWatchWalletSync } from "../hooks/useWatchWalletSync";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

jest.mock("@features/platform-wallet-sync", () => ({
  ...jest.requireActual("@features/platform-wallet-sync"),
  useWalletSyncWatcher: jest.fn(() => ({
    visualPending: false,
    walletSyncError: null,
    onUserRefresh: jest.fn(),
  })),
}));

let client: KeyRingClient;

jest.mock("../hooks/useKeyRingClient", () => ({ useKeyRingClient: () => client }));

const ROTATED_TREE = mockKeyRingTreeRecord({ applicationPath: "m/0'/16'/1'" });

function v1Error(name: string): Error {
  const error = toKeyRingError(Object.assign(new Error(name), { name }));
  if (!error) throw new Error(`${name} is not a key ring error`);
  return error;
}

function renderRefreshNeeded(restore: jest.Mock, trustchainState = mockKeyRingState()) {
  client = fakeKeyRingClient({ restore });
  const view = renderHook(() => useWatchWalletSync(), {
    initialState: { trustchain: trustchainState },
  });
  const { onRefreshNeeded } = jest.mocked(useWalletSyncWatcher).mock.lastCall![0];
  const session: KeyRingSession = selectKeyRingSession(view.store.getState());
  return { ...view, onRefreshNeeded, session };
}

describe("useWatchWalletSync refresh needed", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should store the restored key tree", async () => {
    const restore = jest.fn().mockResolvedValue(keyRingTreeUpdateFixture(ROTATED_TREE));
    const { onRefreshNeeded, store, session } = renderRefreshNeeded(restore);

    await act(() => onRefreshNeeded(session));

    expect(restore).toHaveBeenCalledWith(session);
    expect(store.getState().trustchain.trustchain).toEqual(ROTATED_TREE);
  });

  it("should reset Ledger Sync when this instance was removed (TrustchainEjected)", async () => {
    const restore = jest.fn().mockRejectedValue(v1Error("TrustchainEjected"));
    const state = mockKeyRingState();
    const { onRefreshNeeded, store, session } = renderRefreshNeeded(restore, state);

    await act(() => onRefreshNeeded(session));

    expect(store.getState().trustchain.trustchain).toBeNull();
    expect(store.getState().trustchain.memberCredentials).not.toEqual(state.memberCredentials);
    expect(track).toHaveBeenCalledWith("ledgersync_deactivated");
  });

  it("should keep the state on any other failure", async () => {
    const restore = jest.fn().mockRejectedValue(new Error("network down"));
    const state = mockKeyRingState();
    const { onRefreshNeeded, store, session } = renderRefreshNeeded(restore, state);

    await act(() => onRefreshNeeded(session));

    expect(store.getState().trustchain).toEqual(state);
    expect(track).not.toHaveBeenCalled();
  });

  it("should keep the state on a key ring failure that is not a removal", async () => {
    const restore = jest.fn().mockRejectedValue(v1Error("TrustchainNotAllowed"));
    const state = mockKeyRingState();
    const { onRefreshNeeded, store, session } = renderRefreshNeeded(restore, state);

    await act(() => onRefreshNeeded(session));

    expect(store.getState().trustchain).toEqual(state);
    expect(track).not.toHaveBeenCalled();
  });

  describe("after the client was replaced by an environment switch", () => {
    type TreeUpdate = ReturnType<typeof keyRingTreeUpdateFixture>;

    function renderSwitchingRefresh() {
      let resolveRestore!: (update: TreeUpdate) => void;
      let rejectRestore!: (error: Error) => void;
      const heldRestore = new Promise<TreeUpdate>((resolve, reject) => {
        resolveRestore = resolve;
        rejectRestore = reject;
      });
      const state = mockKeyRingState();
      const view = renderRefreshNeeded(
        jest.fn(() => heldRestore),
        state,
      );
      let pendingRefresh!: Promise<void>;
      act(() => {
        pendingRefresh = view.onRefreshNeeded(view.session);
      });
      client = fakeKeyRingClient();
      view.rerender();
      return { ...view, state, pendingRefresh, resolveRestore, rejectRestore };
    }

    it("should drop a late restored key tree from the old backend", async () => {
      const { store, state, pendingRefresh, resolveRestore } = renderSwitchingRefresh();

      await act(async () => {
        resolveRestore(keyRingTreeUpdateFixture(ROTATED_TREE));
        await pendingRefresh;
      });

      expect(store.getState().trustchain).toEqual(state);
    });

    it("should keep the state on a late member-removed rejection from the old backend", async () => {
      const { store, state, pendingRefresh, rejectRestore } = renderSwitchingRefresh();

      await act(async () => {
        rejectRestore(v1Error("TrustchainEjected"));
        await pendingRefresh;
      });

      expect(store.getState().trustchain).toEqual(state);
      expect(track).not.toHaveBeenCalled();
    });
  });

  it("should do nothing without a member key", async () => {
    const restore = jest.fn();
    const state = mockKeyRingState({ memberCredentials: null });
    const { onRefreshNeeded, session } = renderRefreshNeeded(restore, state);

    await act(() => onRefreshNeeded(session));

    expect(restore).not.toHaveBeenCalled();
  });
});
