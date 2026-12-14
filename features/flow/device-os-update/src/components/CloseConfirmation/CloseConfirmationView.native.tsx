import React from "react";
import { CloseConfirmationContent } from "../sheets/CloseConfirmationContent/CloseConfirmationContent";
import { OsUpdateStateSheet } from "../sheets/OsUpdateStateSheet/OsUpdateStateSheet";
import type { CloseConfirmationViewProps } from "./useCloseConfirmationViewModel";

export function CloseConfirmationView({
  isOpen,
  onDismiss,
  onPressContinue,
  onPressCancel,
}: Readonly<CloseConfirmationViewProps>) {
  return (
    <OsUpdateStateSheet isOpen={isOpen} onClose={onDismiss} hideHeader>
      <CloseConfirmationContent onContinue={onPressContinue} onCancel={onPressCancel} />
    </OsUpdateStateSheet>
  );
}
