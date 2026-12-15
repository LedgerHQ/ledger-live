import React from "react";
import { EligibilityInspectView } from "./EligibilityInspectView";
import { useEligibilityInspectViewModel } from "./useEligibilityInspectViewModel";

export function EligibilityInspect() {
  return <EligibilityInspectView {...useEligibilityInspectViewModel()} />;
}
