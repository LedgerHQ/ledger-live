import React, { useState } from "react";
import { DeviceOnboardingFlowHostView } from "./DeviceOnboardingFlowHostView";
import type { DeviceOnboardingFlowHostProps } from "./types";
import { useDeviceOnboardingFlowHostViewModel } from "./useDeviceOnboardingFlowHostViewModel";

export function DeviceOnboardingFlowHost(props: DeviceOnboardingFlowHostProps) {
  const actor = props.run.actorRef?.current;
  const [run, setRun] = useState({ actor, key: 0 });
  // The actor is cleared at the end. Keep the last screen until a new run starts.
  if (actor && actor !== run.actor) {
    setRun({ actor, key: run.actor ? run.key + 1 : run.key });
  }
  return <RunHost key={run.key} {...props} />;
}

function RunHost(props: DeviceOnboardingFlowHostProps) {
  return <DeviceOnboardingFlowHostView {...useDeviceOnboardingFlowHostViewModel(props)} />;
}

export type { DeviceOnboardingFlowHostProps } from "./types";
