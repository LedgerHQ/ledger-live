import React from "react";
import type { ChecksDrawersProps } from "./types";
import { ChecksDrawersView } from "./ChecksDrawersView";
import { useChecksDrawersViewModel } from "./useChecksDrawersViewModel";

export function ChecksDrawers(props: ChecksDrawersProps) {
  return <ChecksDrawersView {...useChecksDrawersViewModel(props)} />;
}
