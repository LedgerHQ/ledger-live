import { useMemo } from "react";
import { bindUiFlowToSession, type BridgeSession } from "../bridgeSession";
import type { UiHook } from "../handlers/types";

/**
 * The UI hooks of the dapp logic, bound to the session of the request: a request still preparing
 * when its session is closed (e.g. personal_sign) opens no UI, and its callbacks are dropped.
 */
export function useDappSessionUiHook(session: BridgeSession, uiHook: UiHook): UiHook {
  return useMemo(() => {
    const bind =
      <P extends object>(open: (params: P) => void) =>
      (params: P): void => {
        bindUiFlowToSession(session, open)(params);
      };
    return {
      ...uiHook,
      "account.request": bind(uiHook["account.request"]),
      "message.sign": bind(uiHook["message.sign"]),
      "transaction.sign": bind(uiHook["transaction.sign"]),
    };
  }, [session, uiHook]);
}
