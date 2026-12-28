/**
 * @jest-environment jsdom
 */
import keyRingReducer, { selectKeyRingTreeId } from "@domain/entity-key-ring";
import {
  commitKeyRingMemberKey,
  commitKeyRingTree,
  resetKeyRingState,
  selectKeyRingSession,
} from "@features/platform-key-ring";
import { mockEnvironmentKeyRingClient, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import {
  acceptLedgerSyncResult,
  isLedgerSyncOperationCurrent,
  isLedgerSyncOperationSuperseded,
  isSameLedgerSyncOperation,
  startLedgerSyncOperation,
} from "./operation";

type Store = ReturnType<typeof renderLedgerSyncHook>["store"];

function renderStore(trustchain?: ReturnType<typeof keyRingReducer>) {
  return renderLedgerSyncHook(() => null, { trustchain }).store;
}

async function replaceMemberKey(store: Store) {
  const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();
  store.dispatch(resetKeyRingState());
  store.dispatch(commitKeyRingMemberKey(newMemberKey));
}

describe("isLedgerSyncOperationCurrent and isLedgerSyncOperationSuperseded", () => {
  it("should be current and not superseded on the same member and key tree", () => {
    const store = renderStore();
    const operation = startLedgerSyncOperation(store.getState());

    expect(isLedgerSyncOperationCurrent(store.getState(), operation)).toBe(true);
    expect(isLedgerSyncOperationSuperseded(store.getState(), operation)).toBe(false);
  });

  it("should be neither current nor superseded without a member key", () => {
    const store = renderStore(keyRingReducer(undefined, { type: "init" }));
    const operation = startLedgerSyncOperation(store.getState());

    expect(isLedgerSyncOperationCurrent(store.getState(), operation)).toBe(false);
    expect(isLedgerSyncOperationSuperseded(store.getState(), operation)).toBe(false);
  });

  it("should be superseded once the member key was replaced", async () => {
    const store = renderStore();
    const operation = startLedgerSyncOperation(store.getState());

    await replaceMemberKey(store);

    expect(isLedgerSyncOperationCurrent(store.getState(), operation)).toBe(false);
    expect(isLedgerSyncOperationSuperseded(store.getState(), operation)).toBe(true);
  });

  it("should be superseded once another key tree was stored for the same member", () => {
    const store = renderStore();
    const operation = startLedgerSyncOperation(store.getState());

    store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));

    expect(isLedgerSyncOperationCurrent(store.getState(), operation)).toBe(false);
    expect(isLedgerSyncOperationSuperseded(store.getState(), operation)).toBe(true);
  });

  it("should take the member from the session it was given and the key tree from the store", async () => {
    const store = renderStore();
    const startSession = selectKeyRingSession(store.getState());
    await replaceMemberKey(store);

    // The "session" binding: the run holds the session of its start, the store already moved on.
    const operation = startLedgerSyncOperation(store.getState(), startSession);

    expect(operation.session).toBe(startSession);
    expect(operation.treeSession).toBe(selectKeyRingSession(store.getState()));
    expect(isLedgerSyncOperationCurrent(store.getState(), operation)).toBe(false);
    expect(isLedgerSyncOperationSuperseded(store.getState(), operation)).toBe(true);
  });
});

describe("acceptLedgerSyncResult", () => {
  it("should dispatch the result while the operation is current", () => {
    const store = renderStore();
    const operation = startLedgerSyncOperation(store.getState());

    const isStored = store.dispatch(
      acceptLedgerSyncResult(commitKeyRingTree(newTreeUpdate("restored-root")), operation),
    );

    expect(isStored).toBe(true);
    expect(selectKeyRingTreeId(store.getState())).toBe("restored-root");
  });

  it("should return false and dispatch nothing once the key tree changed", () => {
    const store = renderStore();
    const operation = startLedgerSyncOperation(store.getState());
    store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    const before = store.getState().trustchain;

    const isStored = store.dispatch(
      acceptLedgerSyncResult(commitKeyRingTree(newTreeUpdate("late-root")), operation),
    );

    expect(isStored).toBe(false);
    expect(store.getState().trustchain).toBe(before);
  });
});

describe("isSameLedgerSyncOperation", () => {
  it("should be true for two operations of the same member and key tree", () => {
    const store = renderStore();

    expect(
      isSameLedgerSyncOperation(
        startLedgerSyncOperation(store.getState()),
        startLedgerSyncOperation(store.getState()),
      ),
    ).toBe(true);
  });

  it("should be false across a key tree change and across a member key change", async () => {
    const store = renderStore();
    const first = startLedgerSyncOperation(store.getState());
    store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    const afterRotation = startLedgerSyncOperation(store.getState());
    await replaceMemberKey(store);
    const afterReset = startLedgerSyncOperation(store.getState());

    expect(isSameLedgerSyncOperation(first, afterRotation)).toBe(false);
    expect(isSameLedgerSyncOperation(afterRotation, afterReset)).toBe(false);
  });
});
