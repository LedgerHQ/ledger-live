import React from "react";
import type { ChecksScreenProps } from "./types";
import { ChecksView } from "./ChecksView";
import { useChecksViewModel } from "./useChecksViewModel";

export function ChecksScreen(props: ChecksScreenProps) {
  return <ChecksView {...useChecksViewModel(props)} />;
}
