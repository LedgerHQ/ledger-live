import { isDevice } from "expo-device";
import { Platform } from "react-native";

// On Android, isDevice is a guess from build info: a wrong one would remove Bluetooth from a real phone.
const isTrustedAsEmulator = (): boolean => Platform.OS !== "android" || __DEV__;

export const isBleAvailable = (): boolean => isDevice || !isTrustedAsEmulator();
