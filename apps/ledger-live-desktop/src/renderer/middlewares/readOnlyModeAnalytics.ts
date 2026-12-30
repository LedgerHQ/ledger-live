import { Middleware } from "@reduxjs/toolkit";
import {
  trackReadOnlyModeExited,
  type ReadOnlyModeExitSource,
} from "@features/platform-device-onboarding-analytics";
import type { SourceFlow } from "@ledgerhq/live-dmk-shared";
import { updateIdentify } from "~/renderer/analytics/segment";
import { State } from "~/renderer/reducers";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";

type ReadOnlyExitAction = {
  type: "LAST_SEEN_DEVICE_INFO" | "SET_LAST_ONBOARDED_DEVICE";
  meta?: {
    readOnlyExitSource?: ReadOnlyModeExitSource;
    readOnlyExitSourceFlow?: SourceFlow;
  };
};

const isReadOnlyExitAction = (action: unknown): action is ReadOnlyExitAction =>
  Boolean(
    action &&
    typeof action === "object" &&
    "type" in action &&
    (action.type === "LAST_SEEN_DEVICE_INFO" || action.type === "SET_LAST_ONBOARDED_DEVICE"),
  );

const resolveReadOnlyExitSource = (meta?: ReadOnlyExitAction["meta"]): ReadOnlyModeExitSource => {
  if (meta?.readOnlyExitSource) {
    return meta.readOnlyExitSource;
  }
  if (meta?.readOnlyExitSourceFlow === "ledger_sync") {
    return "wallet_sync";
  }
  return "device_connection";
};

export const readOnlyModeAnalyticsMiddleware: Middleware<object, State> =
  store => next => action => {
    const wasReadOnly = !hasOnboardedDeviceSelector(store.getState());
    const result = next(action);
    const isReadOnly = !hasOnboardedDeviceSelector(store.getState());

    if (wasReadOnly && !isReadOnly && isReadOnlyExitAction(action)) {
      const source = resolveReadOnlyExitSource(action.meta);
      trackReadOnlyModeExited(source);
      void updateIdentify();
    }

    return result;
  };
