import React from "react";
import { OsUpdateRecoveryHostView } from "./OsUpdateRecoveryHostView";
import {
  useOsUpdateRecoveryHostViewModel,
  type OsUpdateRecoveryHostProps,
} from "./useOsUpdateRecoveryHostViewModel";

/** Replaces its children with the OS update recovery they start, then renders them again. */
export function OsUpdateRecoveryHost(props: OsUpdateRecoveryHostProps) {
  return <OsUpdateRecoveryHostView {...useOsUpdateRecoveryHostViewModel(props)} />;
}
