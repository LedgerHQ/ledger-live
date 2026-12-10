import { type ReactNode, useCallback, useState } from "react";
import type { OsUpdateRecoveryRequest } from "../OsUpdateRecovery/OsUpdateRecoveryContext";

export type OsUpdateRecoveryHostProps = Readonly<{
  children: ReactNode;
  /** Runs once the recovery stopped, for the host screen to reconnect the device. */
  onDone?: () => void;
}>;

export function useOsUpdateRecoveryHostViewModel({ children, onDone }: OsUpdateRecoveryHostProps) {
  const [recovery, setRecovery] = useState<OsUpdateRecoveryRequest | null>(null);
  const onRecoveryDone = useCallback(() => {
    setRecovery(null);
    onDone?.();
  }, [onDone]);

  return { recovery, startRecovery: setRecovery, onRecoveryDone, children };
}

export type OsUpdateRecoveryHostViewProps = ReturnType<typeof useOsUpdateRecoveryHostViewModel>;
