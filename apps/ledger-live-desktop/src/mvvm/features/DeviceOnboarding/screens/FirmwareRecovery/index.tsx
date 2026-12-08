import React from "react";
import { FirmwareRecoveryView } from "./FirmwareRecoveryView";
import { useFirmwareRecoveryViewModel } from "./useFirmwareRecoveryViewModel";

export default function FirmwareRecovery() {
  const viewModel = useFirmwareRecoveryViewModel();
  return <FirmwareRecoveryView {...viewModel} />;
}
