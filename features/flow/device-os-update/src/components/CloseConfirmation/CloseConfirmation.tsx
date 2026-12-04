import React from "react";
import type { CloseConfirmationProps } from "@features/platform-device-os-update";
import { CloseConfirmationView } from "./CloseConfirmationView";
import { useCloseConfirmationViewModel } from "./useCloseConfirmationViewModel";

export function CloseConfirmation(props: CloseConfirmationProps) {
  return <CloseConfirmationView {...useCloseConfirmationViewModel(props)} />;
}
