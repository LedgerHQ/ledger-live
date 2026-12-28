import React from "react";
import type { QuitConfirmationProps } from "./QuitConfirmation.types";
import { QuitConfirmationView } from "./QuitConfirmationView";
import { useQuitConfirmationViewModel } from "./useQuitConfirmationViewModel";

export function QuitConfirmation(props: QuitConfirmationProps) {
  const viewProps = useQuitConfirmationViewModel(props);
  return <QuitConfirmationView {...viewProps} />;
}
