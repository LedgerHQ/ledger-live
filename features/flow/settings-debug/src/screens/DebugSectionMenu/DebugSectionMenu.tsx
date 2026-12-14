import React from "react";
import { DebugMenuView } from "../../components/DebugMenu/DebugMenuView";
import type { DebugSectionMenuProps } from "./DebugSectionMenu.types";
import { useDebugSectionMenuViewModel } from "./useDebugSectionMenuViewModel";

export function DebugSectionMenu(props: DebugSectionMenuProps) {
  return <DebugMenuView {...useDebugSectionMenuViewModel(props)} />;
}
