import React from "react";
import { BluetoothAndLocationView } from "./BluetoothAndLocationView";
import { useBluetoothAndLocationViewModel } from "./useBluetoothAndLocationViewModel";

export function BluetoothAndLocationScreen() {
  return <BluetoothAndLocationView {...useBluetoothAndLocationViewModel()} />;
}
