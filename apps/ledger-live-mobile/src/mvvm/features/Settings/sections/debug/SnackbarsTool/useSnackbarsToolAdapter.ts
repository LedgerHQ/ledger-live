import { useCallback } from "react";
import type { SnackbarsToolProps } from "@features/flow-settings-debug/native";
import { useToastsActions } from "~/actions/toast";

export function useSnackbarsToolAdapter(): SnackbarsToolProps {
  const { pushToast } = useToastsActions();
  return {
    pushToast: useCallback(
      ({ id, title }) => pushToast({ id, type: "success", icon: "success", title }),
      [pushToast],
    ),
  };
}
