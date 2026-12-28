import React from "react";
import type { AddAccountToolProps } from "./AddAccountTool.types";
import { AddAccountToolView } from "./AddAccountToolView";
import { useAddAccountToolViewModel } from "./useAddAccountToolViewModel";

/** The Add Account tool of Features and flows: runs the Add Account flow of a currency, for desktop only. */
export function AddAccountTool(props: AddAccountToolProps) {
  return <AddAccountToolView {...useAddAccountToolViewModel(props)} />;
}
