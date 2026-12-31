import Config from "react-native-config";

export const getKeychainObservableRange = (): number | undefined => {
  const range = Number.parseInt(Config.KEYCHAIN_OBSERVABLE_RANGE ?? "", 10);
  return Number.isNaN(range) ? undefined : range;
};
