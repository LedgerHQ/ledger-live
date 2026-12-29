import { registerCoinModules } from "./registry";
import { coinModuleLoaders, createCardanoLoader } from "./loaders";

export function registerAllCoins({
  getCardanoKeychainObservableRange,
}: { getCardanoKeychainObservableRange?: () => number | undefined } = {}): void {
  registerCoinModules(
    coinModuleLoaders.map(loader =>
      loader.family === "cardano" ? createCardanoLoader(getCardanoKeychainObservableRange) : loader,
    ),
  );
}
