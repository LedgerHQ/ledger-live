import React from "react";
import type { AddAgentProps } from "./types";
import { AddAgentView } from "./AddAgentView";
import { useAddAgentViewModel } from "./useAddAgentViewModel";

export function AddAgent(props: AddAgentProps) {
  return <AddAgentView {...useAddAgentViewModel(props)} />;
}
