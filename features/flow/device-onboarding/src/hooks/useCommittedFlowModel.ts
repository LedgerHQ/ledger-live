import { useState } from "react";
import type { FlowModel } from "../screens/Flow/types";
import { isTransientFlowModel, resolveCommittedFlowModel } from "../logic/transientScreen";

/** Holds the last committed non-transient FlowModel across deciding/exiting transitions (US-04). */
export function useCommittedFlowModel(model: FlowModel): FlowModel {
  const [lastCommitted, setLastCommitted] = useState<FlowModel | null>(() =>
    isTransientFlowModel(model) ? null : model,
  );

  if (!isTransientFlowModel(model) && model !== lastCommitted) {
    setLastCommitted(model);
  }

  return resolveCommittedFlowModel(model, lastCommitted);
}
