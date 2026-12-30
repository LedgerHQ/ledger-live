import { cardanoDefaults, type CardanoCoinConfig } from "@ledgerhq/coin-cardano/config";
import { currencyDefaultsToLiveConfig } from "../../config";

export const cardanoConfig = currencyDefaultsToLiveConfig(cardanoDefaults);

export const getCardanoCoinConfig = (
  config: CardanoCoinConfig,
  appKeychainObservableRange?: number,
): CardanoCoinConfig =>
  appKeychainObservableRange !== undefined &&
  Number.isInteger(appKeychainObservableRange) &&
  appKeychainObservableRange > 0
    ? { ...config, keychainObservableRange: appKeychainObservableRange }
    : config;
