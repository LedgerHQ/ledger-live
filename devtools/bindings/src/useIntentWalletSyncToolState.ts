import {
  useKeyRingIntentWalletSyncToolState,
  type KeyRingIntentWalletSyncToolState,
  type KeyRingIntentWalletSyncToolStateParams,
} from "./useKeyRingIntentWalletSyncToolState";
import {
  useLegacyIntentWalletSyncToolState,
  type IntentWalletSyncToolState,
  type LegacyIntentWalletSyncToolStateParams,
} from "./useLegacyIntentWalletSyncToolState";

/**
 * What an app injects: the key ring form when it moved to the key ring client, the legacy form
 * until then.
 */
export type IntentWalletSyncToolStateParams =
  | LegacyIntentWalletSyncToolStateParams
  | KeyRingIntentWalletSyncToolStateParams;

function isKeyRingParams(
  params: IntentWalletSyncToolStateParams,
): params is KeyRingIntentWalletSyncToolStateParams {
  return "keyRing" in params;
}

/**
 * Drives the Ledger Sync intents devtool with the form the app passes: its `keyRing` client, or
 * the legacy session SDK. The state carries the run type of that form.
 *
 * @example
 * ```ts
 * const { toolProps, run, onRunCancelled } = useIntentWalletSyncToolState({
 *   keyRing,
 *   addMemberIntentDefinition,
 *   removeMemberIntentDefinition,
 *   resultOrder,
 *   commitKeyRingTree,
 * });
 * ```
 */
export function useIntentWalletSyncToolState(
  params: KeyRingIntentWalletSyncToolStateParams,
): KeyRingIntentWalletSyncToolState;
export function useIntentWalletSyncToolState(
  params: LegacyIntentWalletSyncToolStateParams,
): IntentWalletSyncToolState;
export function useIntentWalletSyncToolState(
  params: IntentWalletSyncToolStateParams,
): IntentWalletSyncToolState | KeyRingIntentWalletSyncToolState {
  // An app passes one form for its whole life, so the same hook runs on every render.
  // oxlint-disable react-hooks/rules-of-hooks, react/hooks
  return isKeyRingParams(params)
    ? useKeyRingIntentWalletSyncToolState(params)
    : useLegacyIntentWalletSyncToolState(params);
  // oxlint-enable react-hooks/rules-of-hooks, react/hooks
}
