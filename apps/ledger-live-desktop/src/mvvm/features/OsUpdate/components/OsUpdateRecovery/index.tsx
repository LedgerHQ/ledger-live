import React from "react";
import { OsUpdateRecoveryView } from "./OsUpdateRecoveryView";
import {
  useOsUpdateRecoveryViewModel,
  type OsUpdateRecoveryProps,
} from "./useOsUpdateRecoveryViewModel";

export {
  OsUpdateRecoveryProvider,
  useStartOsUpdateRecovery,
  type OsUpdateRecoveryRequest,
} from "./OsUpdateRecoveryContext";
export type { OsUpdateRecoveryMode } from "./useOsUpdateRecoveryViewModel";

/** Gets a device stuck in bootloader or OSU mode back to a working state with the OS update flow. */
export function OsUpdateRecovery(props: OsUpdateRecoveryProps) {
  return <OsUpdateRecoveryView {...useOsUpdateRecoveryViewModel(props)} />;
}
