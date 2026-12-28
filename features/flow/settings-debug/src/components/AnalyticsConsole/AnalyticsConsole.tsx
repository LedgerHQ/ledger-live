import React from "react";
import type { AnalyticsConsoleProps } from "./AnalyticsConsole.types";
import { AnalyticsConsoleView } from "./AnalyticsConsoleView";
import { useAnalyticsConsoleViewModel } from "./useAnalyticsConsoleViewModel";

export function AnalyticsConsole(props: AnalyticsConsoleProps) {
  return <AnalyticsConsoleView {...useAnalyticsConsoleViewModel(props)} />;
}
