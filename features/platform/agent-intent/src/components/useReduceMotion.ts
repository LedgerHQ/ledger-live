import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** Undefined until the system answers. Reanimated's hook only knows the value from app start. */
export function useReduceMotion(): boolean | undefined {
  const [reduced, setReduced] = useState<boolean>();
  useEffect(() => {
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    return () => subscription.remove();
  }, []);
  return reduced;
}
