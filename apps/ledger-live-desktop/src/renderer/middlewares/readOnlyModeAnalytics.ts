import { Middleware } from "@reduxjs/toolkit";
import {
  trackReadOnlyModeExited,
  type ReadOnlyModeExitSource,
} from "@features/platform-device-onboarding-analytics";
import { updateIdentify } from "~/renderer/analytics/segment";
import { State } from "~/renderer/reducers";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";

type ReadOnlyExitAction = {
  type: "LAST_SEEN_DEVICE_INFO" | "SET_LAST_ONBOARDED_DEVICE";
  meta?: {
    readOnlyExitSource?: ReadOnlyModeExitSource;
  };
};

const isReadOnlyExitAction = (action: unknown): action is ReadOnlyExitAction =>
  Boolean(
    action &&
    typeof action === "object" &&
    "type" in action &&
    (action.type === "LAST_SEEN_DEVICE_INFO" || action.type === "SET_LAST_ONBOARDED_DEVICE"),
  );

export const readOnlyModeAnalyticsMiddleware: Middleware<object, State> =
  store => next => action => {
    const wasReadOnly = !hasOnboardedDeviceSelector(store.getState());
    const result = next(action);
    const isReadOnly = !hasOnboardedDeviceSelector(store.getState());

    if (wasReadOnly && !isReadOnly && isReadOnlyExitAction(action)) {
      const source = action.meta?.readOnlyExitSource ?? "device_connection";
      trackReadOnlyModeExited(source);
      void updateIdentify();
    }

    return result;
  };
