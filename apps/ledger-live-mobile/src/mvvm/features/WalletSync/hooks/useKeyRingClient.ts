import { createKeyRingClient, type KeyRingClient } from "@features/platform-key-ring";
import { keyRingDeviceBridge } from "../keyRingDeviceBridge";
import { useKeyRingClientSetup, type KeyRingClientSetup } from "./useKeyRingClientSetup";

let cached: Readonly<{ setup: KeyRingClientSetup; client: KeyRingClient }> | null = null;

function isSameSetup(a: KeyRingClientSetup, b: KeyRingClientSetup): boolean {
  return (
    a.mock === b.mock &&
    a.instanceName === b.instanceName &&
    a.apiBaseUrl === b.apiBaseUrl &&
    a.runtime === b.runtime
  );
}

/**
 * The app's key ring client. Every consumer shares one client, so they share its lifecycle; it is
 * rebuilt when the setup changes, such as the environment of the Ledger Sync flag.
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
