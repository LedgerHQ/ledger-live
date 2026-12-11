import { createKeyRingClient, type KeyRingClient } from "@features/platform-key-ring";
import { registerRotationReencryption } from "@features/platform-wallet-sync";
import { keyRingDeviceBridge } from "../keyRingDeviceBridge";
import { type KeyRingClientSetup, useKeyRingClientSetup } from "./useKeyRingClientSetup";

type CachedClient = Readonly<{
  setup: KeyRingClientSetup;
  client: KeyRingClient;
}>;

let cached: CachedClient | null = null;

/**
 * The key ring client of this app. It stays the same object while the setup it was built with
 * holds, and is rebuilt when the flag environment, the mock mode or the store runtime changes.
 * A replaced client keeps its own rotation re-encryption, so an operation still running on it
 * completes as before.
 */
export function useKeyRingClient(): KeyRingClient {
  const setup = useKeyRingClientSetup();
  if (cached === null || !isBuiltWith(cached.setup, setup)) {
    cached = buildClient(setup);
  }
  return cached.client;
}

function isBuiltWith(built: KeyRingClientSetup, next: KeyRingClientSetup): boolean {
  return (
    built.runtime === next.runtime &&
    built.isMockEnv === next.isMockEnv &&
    built.trustchainApiBaseUrl === next.trustchainApiBaseUrl &&
    built.cloudSyncApiBaseUrl === next.cloudSyncApiBaseUrl
  );
}

function buildClient(setup: KeyRingClientSetup): CachedClient {
  const client = createKeyRingClient({
    mock: setup.isMockEnv,
    instanceName: setup.instanceName,
    apiBaseUrl: setup.trustchainApiBaseUrl,
    deviceBridge: keyRingDeviceBridge,
    runtime: setup.runtime,
  });
  registerRotationReencryption(client, {
    cloudSyncApiBaseUrl: setup.cloudSyncApiBaseUrl,
    getCurrentWSState: setup.getCurrentWSState,
  });
  return { setup, client };
}
