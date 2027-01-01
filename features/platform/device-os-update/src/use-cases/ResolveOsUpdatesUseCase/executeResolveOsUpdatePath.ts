import { DeviceActionStatus, UserInteractionRequired } from "@ledgerhq/device-management-kit";
import { ResolveOsUpdatePathDeviceAction } from "@ledgerhq/dmk-ledger-wallet";
import type { OsUpdate } from "@domain/entity-device-os-update";
import type { ResolveOsUpdatePathInput } from "../../types/ResolveOsUpdatePath";
import { toDomainOsUpdate } from "../../utils/dmk/toDomainOsUpdate";

/**
 * Runs the DMK `ResolveOsUpdatePathDeviceAction` on a session and resolves with its OS updates.
 * Rejects on any device action error: use `ResolveOsUpdatesUseCase` for the guarded resolution.
 */
export function executeResolveOsUpdatePath(input: ResolveOsUpdatePathInput): Promise<OsUpdate[]> {
  const { signal } = input;
  if (signal?.aborted) return Promise.reject(signal.reason);

  const deviceAction = new ResolveOsUpdatePathDeviceAction({
    input: { unlockTimeout: input.unlockTimeout ?? 0 },
  });
  const { observable, cancel } = input.dmk.executeDeviceAction({
    sessionId: input.sessionId,
    deviceAction,
  });

  return new Promise((resolve, reject) => {
    let settled = false;
    let unlockRequired = false;
    let subscription: { unsubscribe: () => void } | undefined;

    const setUnlockRequired = (required: boolean) => {
      if (required === unlockRequired) return;
      unlockRequired = required;
      input.onUnlockRequiredChange?.(required);
    };

    const finish = (result: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      signal?.removeEventListener("abort", onAbort);
      subscription?.unsubscribe();
      cancel();
      setUnlockRequired(false);
      result();
    };

    const onAbort = () => finish(() => reject(signal?.reason));
    signal?.addEventListener("abort", onAbort);

    subscription = observable.subscribe({
      next: state => {
        if (settled) return;
        switch (state.status) {
          case DeviceActionStatus.NotStarted:
            return;
          case DeviceActionStatus.Pending:
            setUnlockRequired(
              state.intermediateValue.requiredUserInteraction ===
                UserInteractionRequired.UnlockDevice,
            );
            return;
          case DeviceActionStatus.Completed:
            finish(() => {
              resolve(state.output.map(toDomainOsUpdate));
            });
            return;
          case DeviceActionStatus.Error:
            finish(() => {
              reject(state.error);
            });
            return;
          case DeviceActionStatus.Stopped:
            finish(() => {
              reject(new Error("Resolve OS update path stopped"));
            });
            return;
          default: {
            const unhandled: never = state;
            return unhandled;
          }
        }
      },
      error: error => {
        finish(() => {
          reject(error);
        });
      },
      complete: () => {
        finish(() => {
          reject(new Error("Resolve OS update path completed without a terminal snapshot"));
        });
      },
    });
  });
}
