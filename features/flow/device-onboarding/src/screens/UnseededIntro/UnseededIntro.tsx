import React from "react";
import type { UnseededIntroScreenProps } from "./types";
import { UnseededIntroView } from "./UnseededIntroView";
import { useUnseededIntroViewModel } from "./useUnseededIntroViewModel";

export function UnseededIntroScreen(props: UnseededIntroScreenProps) {
  return <UnseededIntroView {...useUnseededIntroViewModel(props)} />;
}
