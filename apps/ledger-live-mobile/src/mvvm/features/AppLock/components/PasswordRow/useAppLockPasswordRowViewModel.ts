import { selectHasPassword, selectIsHydrated } from "@features/platform-app-lock";
import { useKeepProtection, type KeepProtection } from "../../hooks/useKeepProtection";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useRef } from "react";
import { track } from "@shared/analytics";
import { NavigatorName, ScreenName } from "~/const";
import { useSelector } from "~/context/hooks";
import type { AppLockRowOptions } from "../../types";

export type AppLockPasswordRowViewModel = Readonly<{
  isHydrated: boolean;
  hasPassword: boolean;
  onValueChange: (enabled: boolean) => void;
}> &
  Pick<KeepProtection, "isRefusing" | "onRefusalClose">;

function useAppLockPasswordRowViewModel({
  tracksPress = true,
}: AppLockRowOptions = {}): AppLockPasswordRowViewModel {
  const { navigate } = useNavigation();
  const isHydrated = useSelector(selectIsHydrated);
  const hasPassword = useSelector(selectHasPassword);
  const { isRefusing, onRefusalClose, allowRemoval } = useKeepProtection();
  const isPendingRef = useRef(false);

  const onValueChange = useCallback(
    async (enabled: boolean) => {
      if (tracksPress) {
        track("button_clicked", {
          button: enabled ? "enable" : "disable",
          type: "password",
        });
      }

      if (isPendingRef.current) {
        return;
      }

      isPendingRef.current = true;

      try {
        if (!enabled && !(await allowRemoval("password"))) {
          return;
        }

        if (enabled) {
          navigate(NavigatorName.PasswordAddFlow, {
            screen: ScreenName.PasswordAdd,
            params: { source: "settings" },
          });
        } else {
          navigate(NavigatorName.PasswordModifyFlow);
        }
      } finally {
        isPendingRef.current = false;
      }
    },
    [allowRemoval, navigate, tracksPress],
  );

  return { isHydrated, hasPassword, onValueChange, isRefusing, onRefusalClose };
}

export default useAppLockPasswordRowViewModel;
