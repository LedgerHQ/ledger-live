import { useCallback, useMemo, useState } from "react";
import { useLocation } from "react-router";
import { getCurrentTrackingPage, track } from "@shared/analytics";
import type { ContextMenuViewProps } from "../types";
import { MY_WALLET_TRACKING_BUTTON } from "../../../constants";
import { useContextMenuNavigation } from "./useContextMenuNavigation";

export function useContextMenuViewModel(): ContextMenuViewProps {
  const [open, setOpen] = useState(false);
  const { view, direction, navigateTo, goBack, reset } = useContextMenuNavigation();
  const location = useLocation();

  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);

  const close = useCallback(() => setOpen(false), []);
  const openAvatarPicker = useCallback(() => setIsAvatarPickerOpen(true), []);
  const onAvatarPickerClose = useCallback(() => setIsAvatarPickerOpen(false), []);

  const contextValue = useMemo(
    () => ({ close, view, direction, navigateTo, goBack, openAvatarPicker }),
    [close, view, direction, navigateTo, goBack, openAvatarPicker],
  );

  const onOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen);
      if (nextOpen) {
        reset();
        track("button_clicked", {
          button: MY_WALLET_TRACKING_BUTTON.menu,
          page: getCurrentTrackingPage({ fallback: location.pathname }),
        });
      }
    },
    [location.pathname, reset],
  );

  return {
    open,
    onOpenChange,
    contextValue,
    isAvatarPickerOpen,
    onAvatarPickerClose,
  };
}
