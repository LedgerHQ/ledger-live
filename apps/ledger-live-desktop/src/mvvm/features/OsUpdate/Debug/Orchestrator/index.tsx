import React from "react";
import { WithOsUpdatePorts } from "../../ports/WithOsUpdatePorts";
import { OsUpdatesOrchestratorDebugView } from "./OsUpdatesOrchestratorDebugView";
import { useOsUpdatesOrchestratorDebugViewModel } from "./useOsUpdatesOrchestratorDebugViewModel";

function OsUpdatesOrchestratorDebugContent() {
  return <OsUpdatesOrchestratorDebugView {...useOsUpdatesOrchestratorDebugViewModel()} />;
}

export default function OsUpdatesOrchestratorDebug() {
  return (
    <WithOsUpdatePorts>
      <OsUpdatesOrchestratorDebugContent />
    </WithOsUpdatePorts>
  );
}
