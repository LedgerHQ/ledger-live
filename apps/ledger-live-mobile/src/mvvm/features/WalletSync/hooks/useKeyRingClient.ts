import { createKeyRingClient, type KeyRingClient } from "@features/platform-key-ring";
import { keyRingDeviceBridge } from "../keyRingDeviceBridge";
import { useKeyRingClientSetup, type KeyRingClientSetup } from "./useKeyRingClientSetup";

let cached: Readonly<{ setup: KeyRingClientSetup; client: KeyRingClient }> | null = null;

// A new instance name keeps the client, as on desktop: a rebuild would run a pending activation again.
function isSameSetup(a: KeyRingClientSetup, b: KeyRingClientSetup): boolean {
  return a.mock === b.mock && a.apiBaseUrl === b.apiBaseUrl && a.runtime === b.runtime;
}

/**
 * The app's key ring client. Every consumer shares one client, so they share its lifecycle; it is
 * rebuilt when the environment of the Ledger Sync flag, the mock mode or the store runtime changes.
 */
export function useKeyRingClient(): KeyRingClient {
  const setup = useKeyRingClientSetup();

  if (cached === null || !isSameSetup(cached.setup, setup)) {
    cached = {
      setup,
      client: createKeyRingClient({ ...setup, deviceBridge: keyRingDeviceBridge }),
    };
  }

  return cached.client;
}
