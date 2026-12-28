import React from "react";
import type { MockAccountsToolProps } from "./MockAccountsTool.types";
import { MockAccountsToolView } from "./MockAccountsToolView";
import { useMockAccountsToolViewModel } from "./useMockAccountsToolViewModel";

/** The mock accounts tool of the Mock accounts section, on both platforms. */
export function MockAccountsTool(props: MockAccountsToolProps) {
  return <MockAccountsToolView {...useMockAccountsToolViewModel(props)} />;
}
