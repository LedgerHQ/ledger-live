import type { DeviceManagementKit, DiscoveredDevice } from "@ledgerhq/device-management-kit";

import { disconnectOtherSessions } from "./disconnectOtherSessions";

/**
 * Keeps the other devices' DMK sessions open on connection, and polls each new session every
 * `pollingInterval` ms. A host that polls must pause the refresher around legacy flows, which send
 * each APDU on their own: a ping between two of them can break them.
 */
export type MultiSession = Readonly<{ pollingInterval: number }>;

/**
 * Connects the device under the app's session rule. Without `multiSession`, Ledger Wallet keeps one
 * session at a time with the refresher off, as on every connection before.
 */
export function connectSession(
  dmk: DeviceManagementKit,
  device: DiscoveredDevice,
  multiSession?: MultiSession,
): Promise<string> {
  if (!multiSession) {
    disconnectOtherSessions(dmk, device);
  }
  return dmk.connect({
    device,
    sessionRefresherOptions: multiSession
      ? { isRefresherDisabled: false, pollingInterval: multiSession.pollingInterval }
      : { isRefresherDisabled: true },
  });
}
