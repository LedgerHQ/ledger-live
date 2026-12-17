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

let loadEngine: (() => Promise<ZcashNativeEngine>) | null = null;
let loadedEngine: Promise<ZcashNativeEngine> | null = null;

export function setZcashNativeEngineLoader(load: () => Promise<ZcashNativeEngine>): void {
  loadEngine = load;
  loadedEngine = null;
}

export function loadZcashNativeEngine(): Promise<ZcashNativeEngine> | null {
  if (!loadEngine) return null;
  loadedEngine ??= loadEngine().catch(error => {
    loadedEngine = null;
    throw error;
  });
  return loadedEngine;
}
