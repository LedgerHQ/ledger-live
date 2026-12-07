import { useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { useCameraDevice } from "react-native-vision-camera";
import { useTranslation } from "~/context/Locale";

export function useCameraPermissionsViewModel() {
  const [optimistic, setOptimistic] = useState(false);
  const [mounted, setMounted] = useState(false);
  const isFocused = useIsFocused();
  const device = useCameraDevice("back");
  const { t } = useTranslation();

  return {
    optimistic,
    onOptimisticChange: setOptimistic,
    mounted,
    onMount: () => setMounted(true),
    isFocused,
    device,
    labels: {
      waiting: t("settings.debug.cameraPermissions.waiting"),
      notFocused: t("settings.debug.cameraPermissions.notFocused"),
      optimistic: t("settings.debug.cameraPermissions.optimistic"),
      mount: t("settings.debug.cameraPermissions.mount"),
    },
  };
}
