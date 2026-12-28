import { registerCoinModules } from "./registry";
import { coinModuleLoaders, createCardanoLoader } from "./loaders";

export function registerAllCoins({
  getCardanoKeychainObservableRange,
}: { getCardanoKeychainObservableRange?: () => number | undefined } = {}): void {
  registerCoinModules([
    ...coinModuleLoaders,
    createCardanoLoader(getCardanoKeychainObservableRange),
  ]);
}
