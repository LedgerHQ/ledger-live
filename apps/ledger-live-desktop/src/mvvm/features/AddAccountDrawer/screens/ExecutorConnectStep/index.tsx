import React from "react";
import { ExecutorConnectStepView } from "./ExecutorConnectStepView";
import type { ExecutorConnectStepProps } from "./types";
import { useExecutorConnectStepViewModel } from "./useExecutorConnectStepViewModel";

const ExecutorConnectStep = (props: ExecutorConnectStepProps) => (
  <ExecutorConnectStepView {...useExecutorConnectStepViewModel(props)} />
);

export default ExecutorConnectStep;
