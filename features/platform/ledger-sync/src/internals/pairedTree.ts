import { commitKeyRingTree, type KeyRingTreeUpdate } from "@features/platform-key-ring";
import { trackLedgerSyncActivated } from "../analytics";
import type { LedgerSyncFlowProperties } from "../types";
import { acceptLedgerSyncResult, type LedgerSyncOperation } from "./operation";
import type { LedgerSyncDispatch } from "./store";

/**
 * A pairing ended with a key tree, hosted or joined: stores it unless the key ring changed since
 * `operation` started, and tracks the activation when this instance was not a member before.
 * Returns whether the key tree was stored: when it was not, nothing was tracked.
 */
export function storePairedKeyRingTree(
  dispatch: LedgerSyncDispatch,
  operation: LedgerSyncOperation,
  tree: KeyRingTreeUpdate,
  wasMember: boolean,
  getActivatedEventProperties: () => LedgerSyncFlowProperties,
): boolean {
  const isStored = dispatch(acceptLedgerSyncResult(commitKeyRingTree(tree), operation));
  if (isStored && !wasMember) trackLedgerSyncActivated(getActivatedEventProperties());
  return isStored;
}
