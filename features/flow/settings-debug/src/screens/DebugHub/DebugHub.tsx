import React from "react";
import { DebugMenuView } from "../../components/DebugMenu/DebugMenuView";
import type { DebugHubProps } from "./DebugHub.types";
import { useDebugHubViewModel } from "./useDebugHubViewModel";

export function DebugHub(props: DebugHubProps) {
  return <DebugMenuView {...useDebugHubViewModel(props)} />;
}
