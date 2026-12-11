import React from "react";
import { OsUpdatesOrchestrator } from "@features/platform-device-os-update";
import { OsUpdateTrackingProvider } from "../../hooks/OsUpdateTrackingProvider";
import { OsUpdateStep } from "../../components/OsUpdateStep/OsUpdateStep";
import { CloseConfirmation } from "../../components/CloseConfirmation/CloseConfirmation";
import { WhatsNewScreen } from "../WhatsNew/WhatsNewScreen";
import type { OsUpdateFlowViewProps } from "./useOsUpdateFlowViewModel";

export function OsUpdateFlowView({
  whatsNew,
  orchestratorRun,
  onConfirmStart,
  onOpenReleaseNotes,
  onClose,
  analytics,
}: Readonly<OsUpdateFlowViewProps>) {
  const content = (() => {
    if (orchestratorRun) {
      return (
        <OsUpdatesOrchestrator
          {...orchestratorRun}
          renderStep={props => <OsUpdateStep {...props} osUpdates={orchestratorRun.osUpdates} />}
          renderCloseConfirmation={props => <CloseConfirmation {...props} />}
        />
      );
    }

    if (whatsNew) {
      return (
        <WhatsNewScreen
          name={whatsNew.name}
          version={whatsNew.version}
          notes={whatsNew.notes}
          onOpenReleaseNotes={onOpenReleaseNotes}
          onStart={onConfirmStart}
          onClose={onClose}
        />
      );
    }

    return null;
  })();

  if (!analytics) return content;
  return <OsUpdateTrackingProvider {...analytics}>{content}</OsUpdateTrackingProvider>;
}
