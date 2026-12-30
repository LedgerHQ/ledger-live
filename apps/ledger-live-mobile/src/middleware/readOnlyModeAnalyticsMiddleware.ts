import { Middleware } from "@reduxjs/toolkit";
import {
  trackReadOnlyModeExited,
  type ReadOnlyModeExitSource,
} from "@features/platform-device-onboarding-analytics";
import type { SourceFlow } from "@ledgerhq/live-dmk-shared";
import { SettingsActionTypes } from "~/actions/types";
import { mapSourceFlowToReadOnlyModeExitSource } from "~/reducers/mapSourceFlowToReadOnlyModeExitSource";
import { isOnboardingFlowSelector, readOnlyModeEnabledSelector } from "~/reducers/settings";
import { State } from "~/reducers/types";

type IdentifyCallback = () => void | Promise<void>;

let onReadOnlyModeExitedIdentify: IdentifyCallback | null = null;

export const setOnReadOnlyModeExitedIdentify = (callback: IdentifyCallback | null) => {
  onReadOnlyModeExitedIdentify = callback;
};

type ExitReadOnlyModeAction = {
  type: SettingsActionTypes.SETTINGS_EXIT_READONLY_MODE;
  payload: ReadOnlyModeExitSource;
};

type ExitReadOnlyModeFromSourceFlowAction = {
  type: SettingsActionTypes.SETTINGS_EXIT_READONLY_MODE_FROM_SOURCE_FLOW;
  payload: SourceFlow;
};

const isExitReadOnlyModeAction = (action: unknown): action is ExitReadOnlyModeAction =>
  Boolean(
    action &&
    typeof action === "object" &&
    "type" in action &&
    action.type === SettingsActionTypes.SETTINGS_EXIT_READONLY_MODE &&
    "payload" in action &&
    typeof action.payload === "string",
  );

const isExitReadOnlyModeFromSourceFlowAction = (
  action: unknown,
): action is ExitReadOnlyModeFromSourceFlowAction =>
  Boolean(
    action &&
    typeof action === "object" &&
    "type" in action &&
    action.type === SettingsActionTypes.SETTINGS_EXIT_READONLY_MODE_FROM_SOURCE_FLOW &&
    "payload" in action &&
    typeof action.payload === "string",
  );

const isSetReadOnlyModeFalseAction = (action: unknown): boolean =>
  Boolean(
    action &&
    typeof action === "object" &&
    "type" in action &&
    action.type === SettingsActionTypes.SETTINGS_SET_READONLY_MODE &&
    "payload" in action &&
    action.payload === false,
  );

export const readOnlyModeAnalyticsMiddleware: Middleware<object, State> =
  store => next => action => {
    const wasReadOnly = readOnlyModeEnabledSelector(store.getState());
    const isOnboardingFlow = isOnboardingFlowSelector(store.getState());
    const result = next(action);
    const isReadOnly = readOnlyModeEnabledSelector(store.getState());

    if (wasReadOnly && !isReadOnly) {
      if (isExitReadOnlyModeAction(action)) {
        trackReadOnlyModeExited(action.payload);
        void onReadOnlyModeExitedIdentify?.();
      } else if (isExitReadOnlyModeFromSourceFlowAction(action)) {
        const source = mapSourceFlowToReadOnlyModeExitSource(action.payload, isOnboardingFlow);
        if (source !== null) {
          trackReadOnlyModeExited(source);
          void onReadOnlyModeExitedIdentify?.();
        }
      } else if (isSetReadOnlyModeFalseAction(action)) {
        void onReadOnlyModeExitedIdentify?.();
      }
    }

    return result;
  };
