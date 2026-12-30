import { useEffect } from "react";
import { BackHandler } from "react-native";

/** Gives the Android back button to an open sheet, so it does not leave the screen below it. */
export function useAndroidBack(isActive: boolean, onBack: () => void) {
  useEffect(() => {
    if (!isActive) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [isActive, onBack]);
}
