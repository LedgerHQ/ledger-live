import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";

export type SingleSessionDmk = Pick<
  DeviceManagementKit,
  "listConnectedDevices" | "disconnect" | "disableDeviceSessionRefresher"
>;

export type RestoreSingleSessionOptions = Readonly<{
  /** The session to keep, usually the active one. `null` keeps none. */
  keptSessionId: string | null;
  /** `true` while a job uses the session: it stays open so the job is not interrupted. */
  isBusy: (sessionId: string) => boolean;
}>;

/**
 * Goes back to one DMK session with the session refresher off, when the multi-session mode ends.
 * The kept session and the busy ones stay open with their refresher stopped for good, and every
 * other session is disconnected.
 */
export function restoreSingleSession(
  dmk: SingleSessionDmk,
  { keptSessionId, isBusy }: RestoreSingleSessionOptions,
): void {
  for (const { sessionId } of dmk.listConnectedDevices()) {
    if (sessionId === keptSessionId || isBusy(sessionId)) {
      try {
        dmk.disableDeviceSessionRefresher({ sessionId, blockerId: "single-session" });
      } catch {
        // The session closed meanwhile: there is no refresher left to stop.
      }
    } else {
      dmk.disconnect({ sessionId }).catch(() => undefined);
    }
  }
}
