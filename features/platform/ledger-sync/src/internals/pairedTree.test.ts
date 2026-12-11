import { commitKeyRingTree } from "@features/platform-key-ring";
import { flushAnalytics, listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { newTreeUpdate } from "../__tests__/fixtures";
import { storePairedKeyRingTree } from "./pairedTree";

afterEach(stopAnalytics);

describe("storePairedKeyRingTree", () => {
  const tree = newTreeUpdate("paired-root");

  it("should store the key tree and track the activation of an instance that was not a member", async () => {
    const vendor = listenToAnalytics();
    const dispatch = jest.fn();

    storePairedKeyRingTree(dispatch, tree, false, () => ({ flow: "Ledger Sync" }));

    expect(dispatch).toHaveBeenCalledWith(commitKeyRingTree(tree));
    await flushAnalytics();
    expect(vendor).toHaveBeenCalledWith("ledgersync_activated", { flow: "Ledger Sync" });
  });

  it("should store the key tree without tracking when the instance was already a member", async () => {
    const vendor = listenToAnalytics();
    const dispatch = jest.fn();

    storePairedKeyRingTree(dispatch, tree, true, () => ({ flow: "Ledger Sync" }));

    expect(dispatch).toHaveBeenCalledWith(commitKeyRingTree(tree));
    await flushAnalytics();
    expect(vendor).not.toHaveBeenCalled();
  });
});
