import { useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { useCameraDevice } from "react-native-vision-camera";

export function useCameraPermissionsViewModel() {
  const [optimistic, setOptimistic] = useState(false);
  const [mounted, setMounted] = useState(false);
  const isFocused = useIsFocused();
  const device = useCameraDevice("back");

  return {
    optimistic,
    onOptimisticChange: setOptimistic,
    mounted,
    onMount: () => setMounted(true),
    isFocused,
    device,
  };
}
