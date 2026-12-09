import React from "react";
import type { AgentEnrollmentProps } from "./AgentEnrollment.types";
import { AgentEnrollmentView } from "./AgentEnrollmentView";
import { useAgentEnrollmentViewModel } from "./useAgentEnrollmentViewModel";

export function AgentEnrollment(props: AgentEnrollmentProps) {
  return <AgentEnrollmentView {...useAgentEnrollmentViewModel(props)} />;
}
