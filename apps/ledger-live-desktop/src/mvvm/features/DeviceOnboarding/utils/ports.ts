import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type {
  DeviceOnboardingConnection,
  DeviceOnboardingPorts,
} from "@features/platform-device-onboarding";
import { DeviceManagementKitTransport } from "@ledgerhq/live-dmk-desktop";
import { activeDeviceSessionSubject } from "@ledgerhq/live-dmk-shared";

/**
 * Sessions this host created. Only these are disconnected on release: a session reused from
 * another owner stays connected and published.
 */
const hostCreatedSessionIds = new Set<string>();

/**
 * The ports instance that currently holds each transport. A newer instance that reuses a
 * transport takes it over, so an older instance that closes late leaves it alone.
 */
const holders = new WeakMap<DeviceManagementKitTransport, symbol>();

export function markHostCreatedSession(sessionId: string): void {
  hostCreatedSessionIds.add(sessionId);
}

/**
 * Releases a transport this host opened. `DeviceManagementKitTransport.close()` is a no-op, so the
 * owned DMK session is disconnected explicitly, and the returned promise settles once it is.
 */
export async function releaseTransport(transport: DeviceManagementKitTransport): Promise<void> {
  if (holders.has(transport)) return;
  if (!hostCreatedSessionIds.delete(transport.sessionId)) return;
  if (activeDeviceSessionSubject.value?.transport === transport) {
    activeDeviceSessionSubject.next(null);
  }
  await transport.dmk.disconnect({ sessionId: transport.sessionId });
}

export function createDeviceOnboardingPorts(
  connection: DeviceOnboardingConnection<Device>,
): DeviceOnboardingPorts {
  const { dmk, sessionId } = connection;
  const owner = Symbol("ports");
  let heldTransport: DeviceManagementKitTransport | null = null;

  return {
    openSession() {
      return new Promise(resolve => {
        const publishedTransport = activeDeviceSessionSubject.value?.transport;
        if (
          publishedTransport?.sessionId === sessionId &&
          publishedTransport instanceof DeviceManagementKitTransport
        ) {
          heldTransport = publishedTransport;
        } else {
          heldTransport = new DeviceManagementKitTransport(dmk, sessionId);
          activeDeviceSessionSubject.next({ sessionId, transport: heldTransport });
        }
        holders.set(heldTransport, owner);

        const deviceModelId = dmk.getConnectedDevice({ sessionId }).modelId;
        resolve({ dmk, sessionId, deviceModelId });
      });
    },
    currentSessionId() {
      return heldTransport?.sessionId ?? sessionId;
    },
    async closeSession() {
      const closing = heldTransport;
      heldTransport = null;
      if (!closing || holders.get(closing) !== owner) return;
      holders.delete(closing);
      await releaseTransport(closing);
    },
  };
}
