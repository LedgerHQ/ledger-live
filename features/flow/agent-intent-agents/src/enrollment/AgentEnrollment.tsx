import React from "react";
import type { AgentEnrollmentProps } from "./AgentEnrollment.types";
import { AgentEnrollmentView } from "./AgentEnrollmentView";
import { useAgentEnrollmentViewModel } from "./useAgentEnrollmentViewModel";

function LinkEnrollment(props: AgentEnrollmentProps) {
  return <AgentEnrollmentView {...useAgentEnrollmentViewModel(props)} />;
}

export function AgentEnrollment(props: AgentEnrollmentProps) {
  return <LinkEnrollment key={JSON.stringify(props.search)} {...props} />;
}
