import React from "react";
import type { IntentRequestProps } from "./IntentRequest.types";
import { IntentRequestView } from "./IntentRequestView";
import { useIntentRequestViewModel } from "./useIntentRequestViewModel";

export function IntentRequest(props: IntentRequestProps) {
  return <IntentRequestView {...useIntentRequestViewModel(props)} />;
}
