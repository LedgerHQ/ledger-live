import type { DeviceOnboardingPorts, DeviceOnboardingSession } from "./ports";
import { isRebootedDevice } from "./rebootedDevice";
import type { DeviceOnboardingConnection, OnboardingDevice } from "./runTypes";

/** What the host expects from the connection while the device reboots after an OS update. */
export type RebootExpectation<TDevice extends OnboardingDevice> = {
  /** The device before the reboot, or `null` when it is not known. */
  expectedDevice: TDevice | null;
  /** The session the host released for the reboot: reusing it does not reach the rebooted device. */
  releasedSessionId: string | null;
};

export type AdoptRebootedSessionInput<TDevice extends OnboardingDevice> = {
  connection: DeviceOnboardingConnection<TDevice>;
  createPorts: (connection: DeviceOnboardingConnection<TDevice>) => DeviceOnboardingPorts;
  /** Set only while the device reboots. Without it, the connection is adopted as is. */
  expectation?: RebootExpectation<TDevice>;
  /**
   * Releases a connection that is rejected before it is opened. Only the host knows whether it
   * created the session, so only the host may disconnect it.
   */
  releaseRejected: (connection: DeviceOnboardingConnection<TDevice>) => Promise<void>;
  /** True once the caller moved on (reset, unmount, newer attempt): the opened session is closed. */
  isStale?: () => boolean;
};

export type AdoptRebootedSessionResult<TDevice extends OnboardingDevice> =
  | {
      readonly status: "adopted";
      readonly ports: DeviceOnboardingPorts;
      readonly session: DeviceOnboardingSession;
      readonly device: TDevice;
    }
  | { readonly status: "rejected"; readonly reason: "reused-session" | "different-device" }
  | { readonly status: "stale" };

/**
 * Adopts the connection of a device that rebooted after an OS update. The connection is validated
 * before the session is opened, so a device that is not the rebooted one is never published as the
 * active session. Cleanup always goes through the ports, or through `releaseRejected` before opening.
 */
export async function adoptRebootedSession<TDevice extends OnboardingDevice>({
  connection,
  createPorts,
  expectation,
  releaseRejected,
  isStale = () => false,
}: AdoptRebootedSessionInput<TDevice>): Promise<AdoptRebootedSessionResult<TDevice>> {
  if (isStale()) {
    await releaseRejected(connection).catch(() => undefined);
    return { status: "stale" };
  }

  if (expectation) {
    const rejection = rejectionReason(connection, expectation);
    if (rejection) {
      await releaseRejected(connection).catch(() => undefined);
      return { status: "rejected", reason: rejection };
    }
  }

  const ports = createPorts(connection);
  let session: DeviceOnboardingSession;
  try {
    session = await ports.openSession();
  } catch (error) {
    await ports.closeSession().catch(() => undefined);
    throw error;
  }

  if (isStale()) {
    await ports.closeSession().catch(() => undefined);
    return { status: "stale" };
  }

  return { status: "adopted", ports, session, device: connection.device };
}

function rejectionReason<TDevice extends OnboardingDevice>(
  connection: DeviceOnboardingConnection<TDevice>,
  expectation: RebootExpectation<TDevice>,
): "reused-session" | "different-device" | null {
  if (connection.sessionId === expectation.releasedSessionId) return "reused-session";
  const { expectedDevice } = expectation;
  if (expectedDevice === null || !isRebootedDevice(expectedDevice, connection.device)) {
    return "different-device";
  }
  return null;
}
