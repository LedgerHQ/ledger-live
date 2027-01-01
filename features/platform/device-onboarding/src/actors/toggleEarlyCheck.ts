import {
  isSuccessCommandResult,
  type DeviceManagementKit,
  type DeviceSessionId,
} from "@ledgerhq/device-management-kit";
import { fromCallback } from "xstate";
import { isDeviceBusy } from "../device/errors";
import { EarlyCheckToggle, ToggleEarlyCheckCommand } from "../device/toggleEarlyCheckCommand";
import { withRetries, type RetryPolicy } from "../retry";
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
const earlyCheckExitRetryDelayMs = 1_000;

type PendingEarlyCheckExit = { superseded: boolean; settled: Promise<void> };

const pendingEarlyCheckExits = new Map<DeviceSessionId, PendingEarlyCheckExit>();

/** A device still holding another request rejects the command, so it is sent again until it takes it. */
export function sendEarlyCheckExit(dmk: DeviceManagementKit, sessionId: DeviceSessionId): void {
  const command = new ToggleEarlyCheckCommand(EarlyCheckToggle.Exit);
  const deadline = Date.now() + earlyCheckExitTimeoutMs;
  const exit: PendingEarlyCheckExit = { superseded: false, settled: Promise.resolve() };

  const send = async () => {
    const abortTimeout = deadline - Date.now();
    const result = await dmk.sendCommand({ sessionId, command, abortTimeout });
    if (!isSuccessCommandResult(result) && isDeviceBusy(result.error)) throw result.error;
  };
  const whileBusy: RetryPolicy = {
    attempts: earlyCheckExitTimeoutMs / earlyCheckExitRetryDelayMs,
    delaysMs: [earlyCheckExitRetryDelayMs],
    isRetryable: isDeviceBusy,
  };

  pendingEarlyCheckExits.set(sessionId, exit);
  exit.settled = withRetries(send, whileBusy, {
    isCancelled: () => exit.superseded || Date.now() >= deadline,
  })
    .catch(() => undefined)
    .then(() => {
      if (pendingEarlyCheckExits.get(sessionId) === exit) pendingEarlyCheckExits.delete(sessionId);
    });
}

export function pendingEarlyCheckExit(sessionId: DeviceSessionId): Promise<void> | undefined {
  return pendingEarlyCheckExits.get(sessionId)?.settled;
}

/** A retry must not take the device out of an early check entered since. */
function supersedeEarlyCheckExit(sessionId: DeviceSessionId): void {
  const exit = pendingEarlyCheckExits.get(sessionId);
  if (exit) exit.superseded = true;
}

export const toggleEarlyCheck = fromCallback<ToggleEarlyCheckEvent, ToggleEarlyCheckInput>(
  ({ input, sendBack }) => {
    let stopped = false;

    if (input.toggle === EarlyCheckToggle.Enter) supersedeEarlyCheckExit(input.sessionId);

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
