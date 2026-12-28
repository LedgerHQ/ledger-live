import {
  isSuccessCommandResult,
  type DeviceManagementKit,
  type DeviceSessionId,
} from "@ledgerhq/device-management-kit";
import { fromCallback } from "xstate";
import { EarlyCheckToggle, ToggleEarlyCheckCommand } from "../device/toggleEarlyCheckCommand";
import type { OnboardingEvent } from "../types";

export type ToggleEarlyCheckEvent = Extract<
  OnboardingEvent,
  { type: "EARLY_CHECK_TOGGLED" | "EARLY_CHECK_UNAVAILABLE" }
>;

export type ToggleEarlyCheckInput = {
  dmk: DeviceManagementKit;
  sessionId: DeviceSessionId;
  toggle: EarlyCheckToggle;
};

const earlyCheckExitTimeoutMs = 60_000;
const pendingEarlyCheckExits = new Map<DeviceSessionId, Promise<void>>();

export function sendEarlyCheckExit(dmk: DeviceManagementKit, sessionId: DeviceSessionId): void {
  const command = new ToggleEarlyCheckCommand(EarlyCheckToggle.Exit);
  const exit: Promise<void> = dmk
    .sendCommand({ sessionId, command, abortTimeout: earlyCheckExitTimeoutMs })
    .catch(() => undefined)
    .then(() => {
      if (pendingEarlyCheckExits.get(sessionId) === exit) pendingEarlyCheckExits.delete(sessionId);
    });
  pendingEarlyCheckExits.set(sessionId, exit);
}

export function pendingEarlyCheckExit(sessionId: DeviceSessionId): Promise<void> | undefined {
  return pendingEarlyCheckExits.get(sessionId);
}

export const toggleEarlyCheck = fromCallback<ToggleEarlyCheckEvent, ToggleEarlyCheckInput>(
  ({ input, sendBack }) => {
    let stopped = false;

    input.dmk
      .sendCommand({
        sessionId: input.sessionId,
        command: new ToggleEarlyCheckCommand(input.toggle),
      })
      .then(result => {
        if (!stopped) {
          sendBack(
            isSuccessCommandResult(result)
              ? { type: "EARLY_CHECK_TOGGLED" }
              : { type: "EARLY_CHECK_UNAVAILABLE", output: result.error },
          );
        }
      })
      .catch((error: unknown) => {
        if (!stopped) {
          sendBack({ type: "EARLY_CHECK_UNAVAILABLE", output: error });
        }
      });

    return () => {
      stopped = true;
    };
  },
);
