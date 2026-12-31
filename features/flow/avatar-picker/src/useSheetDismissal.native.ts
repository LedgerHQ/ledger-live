import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useAreBottomSheetsLocked } from "@shared/ui-queued-bottom-sheet";
import { useAndroidBack } from "./useAndroidBack";
import type { AvatarPickerProps } from "./AvatarPicker.types";

export function useSheetDismissal({ isOpen, onClose }: AvatarPickerProps) {
  const [isSheetVisibleToUser, setIsSheetVisibleToUser] = useState(false);
  const areSheetsLocked = useAreBottomSheetsLocked();

  // Update before the sheet's passive cleanup reports a close already requested by the parent.
  const isOpenRef = useRef(isOpen);
  useLayoutEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);
  const closeWhileRequested = useCallback(() => {
    if (isOpenRef.current) onClose();
  }, [onClose]);

  useAndroidBack(isOpen && isSheetVisibleToUser && !areSheetsLocked, onClose);

  const onOpened = useCallback(() => setIsSheetVisibleToUser(true), []);
  const onModalHide = useCallback(() => setIsSheetVisibleToUser(false), []);

  return { closeWhileRequested, onOpened, onModalHide };
}
