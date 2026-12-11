import { commitKeyRingTree, type KeyRingTreeUpdate } from "@features/platform-key-ring";
import { trackLedgerSyncActivated } from "../analytics";
import type { LedgerSyncFlowProperties } from "../types";
import type { LedgerSyncDispatch } from "./store";

/**
 * A pairing ended with a key tree, hosted or joined: stores it, and tracks the activation when this
 * instance was not a member before.
 */
export function storePairedKeyRingTree(
  dispatch: LedgerSyncDispatch,
  tree: KeyRingTreeUpdate,
  wasMember: boolean,
  getActivatedEventProperties: () => LedgerSyncFlowProperties,
): void {
  dispatch(commitKeyRingTree(tree));
  if (!wasMember) trackLedgerSyncActivated(getActivatedEventProperties());
}
