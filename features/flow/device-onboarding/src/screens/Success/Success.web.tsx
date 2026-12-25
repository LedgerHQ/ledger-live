import React from "react";
import type { SuccessScreenProps } from "./types";
import { SuccessView } from "./SuccessView";
import { useSuccessViewModel } from "./useSuccessViewModel";

export function SuccessScreen(props: SuccessScreenProps) {
  return <SuccessView {...useSuccessViewModel(props)} />;
}
