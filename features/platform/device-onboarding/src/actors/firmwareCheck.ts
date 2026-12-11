import {
  DEFAULT_UNLOCK_TIMEOUT_MS,
  UserInteractionRequired,
  type DeviceManagementKit,
  type DeviceSessionId,
} from "@ledgerhq/device-management-kit";
import {
  ResolveOsUpdatePathDeviceAction,
  type ResolveOsUpdatePathDAError,
  type ResolveOsUpdatePathDAIntermediateValue,
  type ResolveOsUpdatePathDAOutput,
} from "@ledgerhq/dmk-ledger-wallet";
import { fromCallback } from "xstate";
import { createDeviceActionRunner } from "../device/deviceAction";
import { isCatalogueUnreachable } from "../device/errors";
import { createRetryPolicy, withRetries, type RetryPolicy } from "../retry";
import type { OnboardingEvent } from "../types";

export type FirmwareCheckEvent = Extract<
  OnboardingEvent,
  {
    type: "LOCKED" | "FIRMWARE_UP_TO_DATE" | "FIRMWARE_UPDATE_AVAILABLE" | "FIRMWARE_CHECK_FAILED";
  }
>;

export type FirmwareCheckInput = {
  dmk: DeviceManagementKit;
  sessionId: DeviceSessionId;
  retryPolicy?: RetryPolicy;
};

export function mapOsUpdatePath(osUpdates: ResolveOsUpdatePathDAOutput): FirmwareCheckEvent {
  const availableUpdate = osUpdates.at(-1);

  return availableUpdate === undefined
    ? { type: "FIRMWARE_UP_TO_DATE" }
    : { type: "FIRMWARE_UPDATE_AVAILABLE", output: { availableUpdate } };
}

export const firmwareCheck = fromCallback<FirmwareCheckEvent, FirmwareCheckInput>(
  ({ input, sendBack }) => {
    let stopped = false;
    let reportedLock = false;

    const runner = createDeviceActionRunner<
      ResolveOsUpdatePathDAOutput,
      ResolveOsUpdatePathDAError,
      ResolveOsUpdatePathDAIntermediateValue
    >(
      () =>
        input.dmk.executeDeviceAction({
          sessionId: input.sessionId,
          deviceAction: new ResolveOsUpdatePathDeviceAction({
            input: { unlockTimeout: DEFAULT_UNLOCK_TIMEOUT_MS },
          }),
        }),
      ({ requiredUserInteraction }) => {
        if (stopped || reportedLock) return;
        if (requiredUserInteraction !== UserInteractionRequired.UnlockDevice) return;

        reportedLock = true;
        sendBack({ type: "LOCKED" });
      },
    );

    const policy = input.retryPolicy ?? createRetryPolicy(isCatalogueUnreachable);

    withRetries(runner.run, policy, { isCancelled: () => stopped })
      .then(osUpdates => {
        if (!stopped) {
          sendBack(mapOsUpdatePath(osUpdates));
        }
      })
      .catch((error: unknown) => {
        if (!stopped) {
          sendBack({ type: "FIRMWARE_CHECK_FAILED", output: error });
        }
      });

    return () => {
      stopped = true;
      runner.stop();
    };
  },
);
