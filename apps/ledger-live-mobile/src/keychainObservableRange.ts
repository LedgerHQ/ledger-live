import Config from "react-native-config";
import { parseNumber } from "@ledgerhq/live-common/utils/parseNumber";

export const getKeychainObservableRange = (): number | undefined =>
  parseNumber(Config.KEYCHAIN_OBSERVABLE_RANGE);
