import { createKeyRingClient, type KeyRingClient } from "@features/platform-key-ring";
import { registerRotationReencryption } from "@features/platform-wallet-sync";
import { keyRingDeviceBridge } from "../keyRingDeviceBridge";
import { useKeyRingClientSetup, type KeyRingClientSetup } from "./useKeyRingClientSetup";

let cached: Readonly<{ setup: KeyRingClientSetup; client: KeyRingClient }> | null = null;

function isSameSetup(a: KeyRingClientSetup, b: KeyRingClientSetup): boolean {
  return (
    a.mock === b.mock &&
    a.instanceName === b.instanceName &&
    a.apiBaseUrl === b.apiBaseUrl &&
    a.runtime === b.runtime &&
    a.cloudSyncApiBaseUrl === b.cloudSyncApiBaseUrl
  );
}

function buildClient(setup: KeyRingClientSetup): KeyRingClient {
  const client = createKeyRingClient({
    mock: setup.mock,
    instanceName: setup.instanceName,
    apiBaseUrl: setup.apiBaseUrl,
    runtime: setup.runtime,
    deviceBridge: keyRingDeviceBridge,
  });
  registerRotationReencryption(client, {
    cloudSyncApiBaseUrl: setup.cloudSyncApiBaseUrl,
    getCurrentWSState: setup.getCurrentWSState,
  });
  return client;
}

/**
 * The app's key ring client. Every consumer shares one client, so they share its lifecycle; it is
 * rebuilt when the setup changes, such as the environment of the Ledger Sync flag. A replaced
 * client keeps its own rotation re-encryption, so an operation still running on it completes as
 * before.
 */
export function useKeyRingClient(): KeyRingClient {
  const setup = useKeyRingClientSetup();

  if (cached === null || !isSameSetup(cached.setup, setup)) {
    cached = { setup, client: buildClient(setup) };
  }

  return cached.client;
}
