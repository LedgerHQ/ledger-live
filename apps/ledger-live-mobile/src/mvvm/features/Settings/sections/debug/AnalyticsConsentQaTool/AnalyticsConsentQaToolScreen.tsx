import React from "react";
import { AnalyticsConsentQaToolView } from "./AnalyticsConsentQaToolView";
import { useAnalyticsConsentQaToolViewModel } from "./useAnalyticsConsentQaToolViewModel";

export function AnalyticsConsentQaToolScreen() {
  return <AnalyticsConsentQaToolView {...useAnalyticsConsentQaToolViewModel()} />;
}
