import React from "react";
import { ConfirmationView } from "./ConfirmationView";
import { useConfirmationViewModel, type ConfirmationProps } from "./useConfirmationViewModel";

export default function Confirmation(props: ConfirmationProps) {
  return <ConfirmationView {...useConfirmationViewModel(props)} />;
}
