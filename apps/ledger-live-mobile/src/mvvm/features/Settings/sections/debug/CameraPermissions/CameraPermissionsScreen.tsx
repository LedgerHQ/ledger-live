import React from "react";
import { CameraPermissionsView } from "./CameraPermissionsView";
import { useCameraPermissionsViewModel } from "./useCameraPermissionsViewModel";

export function CameraPermissionsScreen() {
  return <CameraPermissionsView {...useCameraPermissionsViewModel()} />;
}
