import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import {
  selectKeyRingSession,
  toKeyRingError,
  type KeyRingClient,
} from "@features/platform-key-ring";
import { fakeKeyRingClient, keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { track } from "@shared/analytics";
import { act, renderHook } from "tests/testSetup";
import { useOnTrustchainRefreshNeeded } from "../hooks/useOnTrustchainRefreshNeeded";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const ROTATED_TREE = mockKeyRingTreeRecord({ applicationPath: "m/0'/16'/1'" });

function v1Error(name: string): Error {
  const error = toKeyRingError(Object.assign(new Error(name), { name }));
  if (!error) throw new Error(`${name} is not a key ring error`);
  return error;
}

function renderRefresh(client: KeyRingClient, trustchainState = mockKeyRingState()) {
  const view = renderHook(() => useOnTrustchainRefreshNeeded(client), {
    initialState: { trustchain: trustchainState },
  });
  const session = selectKeyRingSession(view.store.getState());
  return { ...view, session };
}

describe("useOnTrustchainRefreshNeeded", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should store the restored key tree", async () => {
    const restore = jest.fn().mockResolvedValue(keyRingTreeUpdateFixture(ROTATED_TREE));
    const { result, store, session } = renderRefresh(fakeKeyRingClient({ restore }));

    await act(() => result.current(session));

    expect(restore).toHaveBeenCalledWith(session);
    expect(store.getState().trustchain.trustchain).toEqual(ROTATED_TREE);
  });

  it("should reset Ledger Sync when this instance was removed (TrustchainEjected)", async () => {
    const restore = jest.fn().mockRejectedValue(v1Error("TrustchainEjected"));
    const state = mockKeyRingState();
    const { result, store, session } = renderRefresh(fakeKeyRingClient({ restore }), state);

    await act(() => result.current(session));

    expect(store.getState().trustchain.trustchain).toBeNull();
    expect(store.getState().trustchain.memberCredentials).not.toEqual(state.memberCredentials);
    expect(track).toHaveBeenCalledWith("ledgersync_deactivated");
  });

  it("should keep the state on any other failure", async () => {
    const restore = jest.fn().mockRejectedValue(new Error("network down"));
    const state = mockKeyRingState();
    const { result, store, session } = renderRefresh(fakeKeyRingClient({ restore }), state);

    await act(() => result.current(session));

    expect(store.getState().trustchain).toEqual(state);
    expect(track).not.toHaveBeenCalled();
  });

  describe("after the client was replaced by an environment switch", () => {
    function renderSwitchingRefresh(retiredRestore: KeyRingClient["restore"]) {
      const retired = fakeKeyRingClient({ restore: retiredRestore });
      const state = mockKeyRingState();
      const view = renderHook(({ client }) => useOnTrustchainRefreshNeeded(client), {
        initialState: { trustchain: state },
        initialProps: { client: retired },
      });
      const session = selectKeyRingSession(view.store.getState());
      const pendingRefresh = view.result.current(session);
      view.rerender({ client: fakeKeyRingClient() });
      return { ...view, state, pendingRefresh };
    }

    it("should drop a late restored key tree from the old backend", async () => {
      let resolveRestore: (update: ReturnType<typeof keyRingTreeUpdateFixture>) => void = () => {};
      const { store, state, pendingRefresh } = renderSwitchingRefresh(
        () => new Promise(resolve => (resolveRestore = resolve)),
      );

      await act(async () => {
        resolveRestore(keyRingTreeUpdateFixture(ROTATED_TREE));
        await pendingRefresh;
      });

      expect(store.getState().trustchain).toEqual(state);
    });

    it("should keep the state on a late member-removed rejection from the old backend", async () => {
      let rejectRestore: (error: Error) => void = () => {};
      const { store, state, pendingRefresh } = renderSwitchingRefresh(
        () => new Promise((_, reject) => (rejectRestore = reject)),
      );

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
    const { result, session } = renderRefresh(fakeKeyRingClient({ restore }), state);

    await act(() => result.current(session));

    expect(restore).not.toHaveBeenCalled();
  });
});
