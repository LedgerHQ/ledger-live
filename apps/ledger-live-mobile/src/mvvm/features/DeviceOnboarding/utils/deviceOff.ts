import { ConnectionErrorTypes, DiscoveryErrorTypes } from "@ledgerhq/live-dmk-mobile";
import { reconnectTimeoutMs } from "@features/flow-device-onboarding";

const interactiveErrors = new Set<string>([
  ...Object.values(DiscoveryErrorTypes),
  ...Object.values(ConnectionErrorTypes),
]);

export const powerOnAfterUpdateDelayMs = 20_000;
export const giveUpAfterPowerOnMs = reconnectTimeoutMs;

export function canRetryWithoutUser(error: string): boolean {
  return !interactiveErrors.has(error);
}
