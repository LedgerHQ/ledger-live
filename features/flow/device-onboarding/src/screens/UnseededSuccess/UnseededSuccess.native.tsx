import React from "react";
import type { UnseededSuccessScreenProps } from "./types";
import { UnseededSuccessView } from "./UnseededSuccessView";
import { useUnseededSuccessViewModel } from "./useUnseededSuccessViewModel";

export function UnseededSuccessScreen(props: UnseededSuccessScreenProps) {
  return <UnseededSuccessView {...useUnseededSuccessViewModel(props)} />;
}
