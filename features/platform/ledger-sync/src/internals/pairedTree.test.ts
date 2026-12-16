/**
 * @jest-environment jsdom
 */
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import { commitKeyRingTree, resetKeyRingState } from "@features/platform-key-ring";
import { flushAnalytics, listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { startLedgerSyncOperation } from "./operation";
import { storePairedKeyRingTree } from "./pairedTree";

afterEach(stopAnalytics);

function setup() {
  const { store } = renderLedgerSyncHook(() => null);
  return { store, operation: startLedgerSyncOperation(store.getState()) };
}

describe("storePairedKeyRingTree", () => {
  const tree = newTreeUpdate("paired-root");

  it("should store the key tree and track the activation of an instance that was not a member", async () => {
    const vendor = listenToAnalytics();
    const { store, operation } = setup();

    const isStored = storePairedKeyRingTree(store.dispatch, operation, tree, false, () => ({
      flow: "Ledger Sync",
    }));

    expect(isStored).toBe(true);
    expect(selectKeyRingTreeId(store.getState())).toBe("paired-root");
    await flushAnalytics();
    expect(vendor).toHaveBeenCalledWith("ledgersync_activated", { flow: "Ledger Sync" });
  });

  it("should store the key tree without tracking when the instance was already a member", async () => {
    const vendor = listenToAnalytics();
    const { store, operation } = setup();

    storePairedKeyRingTree(store.dispatch, operation, tree, true, () => ({ flow: "Ledger Sync" }));

    expect(selectKeyRingTreeId(store.getState())).toBe("paired-root");
    await flushAnalytics();
    expect(vendor).not.toHaveBeenCalled();
  });

  it.each([
    ["Ledger Sync was reset", () => resetKeyRingState()],
    ["another key tree was stored", () => commitKeyRingTree(newTreeUpdate("rotated-root"))],
  ])("should store nothing and track nothing once %s", async (_, change) => {
    const vendor = listenToAnalytics();
    const { store, operation } = setup();
    store.dispatch(change());
    const treeIdBefore = selectKeyRingTreeId(store.getState());

    const isStored = storePairedKeyRingTree(store.dispatch, operation, tree, false, () => ({
      flow: "Ledger Sync",
    }));

    expect(isStored).toBe(false);
    expect(selectKeyRingTreeId(store.getState())).toBe(treeIdBefore);
    await flushAnalytics();
    expect(vendor).not.toHaveBeenCalled();
  });
});
