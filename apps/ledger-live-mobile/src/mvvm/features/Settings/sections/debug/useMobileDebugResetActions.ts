import { useMemo } from "react";
import { Alert } from "react-native";
import { useDispatch } from "~/context/hooks";
import { dangerouslyOverrideState } from "~/actions/settings";
import { INITIAL_STATE as settings } from "~/reducers/settings";
import { INITIAL_STATE as ble } from "~/reducers/ble";

export function confirmDestructiveOperation(callback: () => void) {
  Alert.alert(
    "Destructive operation",
    "There is no coming back from this.",
    [
      { text: "Destroy", style: "destructive", onPress: callback },
      { text: "Cancel", style: "cancel" },
    ],
    { cancelable: true },
  );
}

export function useMobileDebugResetActions() {
  const dispatch = useDispatch();
  return useMemo(
    () => ({
      restoreSettings: () =>
        confirmDestructiveOperation(() => dispatch(dangerouslyOverrideState({ settings }))),
      forgetDevices: () =>
        confirmDestructiveOperation(() => dispatch(dangerouslyOverrideState({ ble }))),
    }),
    [dispatch],
  );
}
