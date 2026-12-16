import React from "react";
import type { AgentEnrollmentProps } from "./types";
import { AgentEnrollmentView } from "./AgentEnrollmentView";
import { useAgentEnrollmentViewModel } from "./useAgentEnrollmentViewModel";

function LinkEnrollment({ headerHeight = 0, ...props }: AgentEnrollmentProps) {
  return (
    <AgentEnrollmentView {...useAgentEnrollmentViewModel(props)} headerHeight={headerHeight} />
  );
}

export function AgentEnrollment(props: AgentEnrollmentProps) {
  return <LinkEnrollment key={JSON.stringify(props.search)} {...props} />;
}
