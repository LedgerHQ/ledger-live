import { isDevice } from "expo-device";
import { Platform } from "react-native";

// On Android, isDevice is a guess from build info: a wrong one would remove Bluetooth from a real phone.
export const isBleAvailable = (): boolean => isDevice || (Platform.OS === "android" && !__DEV__);
