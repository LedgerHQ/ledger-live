import React from "react";
import type { UnseededIntroWebScreenProps } from "./types";
import { UnseededIntroView } from "./UnseededIntroView";
import { useUnseededIntroViewModel } from "./useUnseededIntroViewModel";

export function UnseededIntroScreen(props: UnseededIntroWebScreenProps) {
  return <UnseededIntroView {...useUnseededIntroViewModel(props)} />;
}
