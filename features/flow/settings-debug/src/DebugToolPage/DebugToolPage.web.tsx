import React from "react";
import { DebugToolPageView } from "./DebugToolPageView";
import type { DebugToolPageProps } from "./DebugToolPage.types";
import { useDebugToolPageViewModel } from "./useDebugToolPageViewModel";

/** A Debug tool the desktop app shows inside the new Settings: its title, a back arrow to its category, then the tool. */
export function DebugToolPage(props: DebugToolPageProps) {
  return <DebugToolPageView {...useDebugToolPageViewModel(props)} />;
}
