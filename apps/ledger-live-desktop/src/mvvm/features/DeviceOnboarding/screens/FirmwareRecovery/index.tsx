import React from "react";
import { OsUpdateRecoveryHost } from "LLD/features/OsUpdate/components/OsUpdateRecoveryHost";
import { FirmwareRecoveryView } from "./FirmwareRecoveryView";
import { useFirmwareRecoveryViewModel } from "./useFirmwareRecoveryViewModel";

export default function FirmwareRecovery() {
  const viewModel = useFirmwareRecoveryViewModel();
  return (
    <OsUpdateRecoveryHost onDone={viewModel.onRecoveryEnd}>
      <FirmwareRecoveryView {...viewModel} />
    </OsUpdateRecoveryHost>
  );
}
