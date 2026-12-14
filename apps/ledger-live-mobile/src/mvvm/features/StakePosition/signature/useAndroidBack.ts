import { useEffect } from "react";
import { BackHandler } from "react-native";

/**
 * A sheet does not capture the Android back, which would reach the screen behind it. While active,
 * the press is consumed, whatever `onBack` is: a sheet that cannot be left passes none.
 */
export function useAndroidBack(isActive: boolean, onBack: (() => void) | undefined) {
  useEffect(() => {
    if (!isActive) return;

    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack?.();
      return true;
    });

    return () => subscription.remove();
  }, [isActive, onBack]);
}
