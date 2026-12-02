import React from "react";
import { NavBar, NavBarBackButton, NavBarTitle } from "@ledgerhq/lumen-ui-react";
import type { DebugMenuHeaderViewProps } from "./DebugMenu/DebugMenuView.types";

export function DebugNavBar({ title, backLabel, onBack }: DebugMenuHeaderViewProps) {
  return (
    <NavBar>
      <NavBarBackButton aria-label={backLabel} onClick={onBack} />
      <NavBarTitle>{title}</NavBarTitle>
    </NavBar>
  );
}
