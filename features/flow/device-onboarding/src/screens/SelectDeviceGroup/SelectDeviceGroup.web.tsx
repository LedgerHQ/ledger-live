import React from "react";
import { SelectDeviceGroupView } from "./SelectDeviceGroupView";
import type { SelectDeviceGroupScreenProps } from "./types";
import { useSelectDeviceGroupViewModel } from "./useSelectDeviceGroupViewModel";

export function SelectDeviceGroupScreen(props: SelectDeviceGroupScreenProps) {
  return <SelectDeviceGroupView {...useSelectDeviceGroupViewModel(props)} />;
}
