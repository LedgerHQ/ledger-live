import type * as ZcashReactNative from "@ledgerhq/zcash-utils-react-native";

export type ZcashNativeEngine = Pick<
  typeof ZcashReactNative,
  | "chainTip"
  | "findBlockHeight"
  | "deriveOrchardAddress"
  | "transactionDetails"
  | "syncStart"
  | "syncFinish"
  | "syncCancel"
  | "syncFree"
>;

let loadedEngine: Promise<ZcashNativeEngine> | null = null;

/**
 * Loads the native engine on the first call only, so the app evaluates it when a Zcash
 * job first runs instead of at startup. A failed load is retried on the next call.
 */
export function loadZcashNativeEngine(): Promise<ZcashNativeEngine> {
  loadedEngine ??= import("@ledgerhq/zcash-utils-react-native").catch((error: unknown) => {
    loadedEngine = null;
    throw error;
  });
  return loadedEngine;
}
