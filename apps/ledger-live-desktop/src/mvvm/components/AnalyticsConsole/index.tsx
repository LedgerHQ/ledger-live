import React from "react";
import { AnalyticsConsoleView } from "./AnalyticsConsoleView";
import { useAnalyticsConsoleViewModel } from "./useAnalyticsConsoleViewModel";

function AnalyticsConsole() {
  const viewModel = useAnalyticsConsoleViewModel();
  return <AnalyticsConsoleView {...viewModel} />;
}

export default AnalyticsConsole;
