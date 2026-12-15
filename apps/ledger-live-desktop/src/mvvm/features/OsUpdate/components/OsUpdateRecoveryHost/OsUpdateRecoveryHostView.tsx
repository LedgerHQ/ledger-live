import React from "react";
import { OsUpdateRecovery, OsUpdateRecoveryProvider } from "../OsUpdateRecovery";
import type { OsUpdateRecoveryHostViewProps } from "./useOsUpdateRecoveryHostViewModel";

export function OsUpdateRecoveryHostView({
  recovery,
  startRecovery,
  onRecoveryDone,
  children,
}: Readonly<OsUpdateRecoveryHostViewProps>) {
  if (recovery) return <OsUpdateRecovery {...recovery} onDone={onRecoveryDone} />;

  return <OsUpdateRecoveryProvider value={startRecovery}>{children}</OsUpdateRecoveryProvider>;
}
