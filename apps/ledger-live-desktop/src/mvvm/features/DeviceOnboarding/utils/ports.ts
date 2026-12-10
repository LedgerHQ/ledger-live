import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type {
  DeviceOnboardingConnection,
  DeviceOnboardingPorts,
} from "@features/platform-device-onboarding";
import { DeviceManagementKitTransport } from "@ledgerhq/live-dmk-desktop";
import { activeDeviceSessionSubject } from "@ledgerhq/live-dmk-shared";

/**
 * Sessions this host created and that no transport has picked up yet. A session id is only a
 * pending marker: a transport can change its session id during a reconnection.
 */
const hostCreatedSessionIds = new Set<string>();

/**
 * Transports whose session this host created. Only these are disconnected on release: a session
 * reused from another owner stays connected and published. Tracked by object, not by session id,
 * because `exchange()` can replace the session id of the same transport.
 */
const hostCreatedTransports = new WeakSet<DeviceManagementKitTransport>();

/**
 * The ports instance that currently holds each transport. A newer instance that reuses a
 * transport takes it over, so an older instance that closes late leaves it alone.
 */
const holders = new WeakMap<DeviceManagementKitTransport, symbol>();

export function markHostCreatedSession(sessionId: string): void {
  hostCreatedSessionIds.add(sessionId);
}

export function markHostCreatedTransport(transport: DeviceManagementKitTransport): void {
  hostCreatedTransports.add(transport);
}

/**
 * Releases a transport this host opened. `DeviceManagementKitTransport.close()` is a no-op, so the
 * owned DMK session is disconnected explicitly, and the returned promise settles once it is.
 */
export async function releaseTransport(transport: DeviceManagementKitTransport): Promise<void> {
  if (holders.has(transport)) return;
  if (!hostCreatedTransports.delete(transport)) return;
  if (activeDeviceSessionSubject.value?.transport === transport) {
    activeDeviceSessionSubject.next(null);
  }
  await transport.dmk.disconnect({ sessionId: transport.sessionId }).catch(() => undefined);
}

/**
 * Releases a connection rejected before it was opened. Only a session this host created is
 * disconnected: a session another owner reused stays connected and published.
 */
export async function releaseUnopenedConnection(
  connection: DeviceOnboardingConnection<Device>,
): Promise<void> {
  if (!hostCreatedSessionIds.delete(connection.sessionId)) return;
  const published = activeDeviceSessionSubject.value;
  if (published?.sessionId === connection.sessionId) {
    if (published.transport instanceof DeviceManagementKitTransport) {
      if (holders.has(published.transport)) return;
      hostCreatedTransports.delete(published.transport);
    }
    activeDeviceSessionSubject.next(null);
  }
  await connection.dmk.disconnect({ sessionId: connection.sessionId }).catch(() => undefined);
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
        if (hostCreatedSessionIds.delete(sessionId)) markHostCreatedTransport(heldTransport);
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
