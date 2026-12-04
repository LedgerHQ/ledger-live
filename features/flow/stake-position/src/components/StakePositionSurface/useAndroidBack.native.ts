import { useEffect } from "react";
import { BackHandler } from "react-native";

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
