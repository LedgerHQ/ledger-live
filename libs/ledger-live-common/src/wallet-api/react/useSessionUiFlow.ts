import { useMemo } from "react";
import { bindUiFlowToSession, type BridgeSession } from "../bridgeSession";

export function useSessionUiFlow<P extends object, R>(
  session: BridgeSession,
  open: ((params: P) => R) | undefined,
): ((params: P) => R | undefined) | undefined {
  return useMemo(() => open && bindUiFlowToSession(session, open), [session, open]);
}
