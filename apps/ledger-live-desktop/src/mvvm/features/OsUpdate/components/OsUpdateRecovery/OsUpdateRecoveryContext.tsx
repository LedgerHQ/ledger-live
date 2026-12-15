import { createContext, useContext } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { OsUpdateRecoveryMode } from "./useOsUpdateRecoveryViewModel";

export type OsUpdateRecoveryRequest = Readonly<{
  device: Device;
  mode: OsUpdateRecoveryMode;
}>;

const OsUpdateRecoveryContext = createContext<(request: OsUpdateRecoveryRequest) => void>(() => {});

/** The owner of the recovery (the Manager) mounts it, so it outlives the device reboots. */
export const OsUpdateRecoveryProvider = OsUpdateRecoveryContext.Provider;

export const useStartOsUpdateRecovery = () => useContext(OsUpdateRecoveryContext);
