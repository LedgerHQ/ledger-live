import React, { type ReactNode } from "react";
import { OsUpdatePortsProvider } from "@features/flow-device-os-update";
import { useOsUpdatePortsAdapter } from "./useOsUpdatePortsAdapter";

/** Mounts the desktop ports for the debug screens, which render the flow outside its route. */
export function WithOsUpdatePorts({ children }: Readonly<{ children: ReactNode }>) {
  const ports = useOsUpdatePortsAdapter();
  return <OsUpdatePortsProvider ports={ports}>{children}</OsUpdatePortsProvider>;
}
