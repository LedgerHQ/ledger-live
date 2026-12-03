import type { AccountGate, AccountGateStatus, AssetGate, AssetStatus } from "./schema";

/** What stops the account receiving: its onboarding first, then the asset gate. */
export function receiveGate(
  { gate }: AccountGateStatus,
  asset?: AssetStatus,
): AccountGate | AssetGate | null {
  if (gate) return gate;
  return asset?.gate ?? null;
}

/** What stops the account sending, whatever the asset. */
export function sendGate({ gate }: AccountGateStatus): AccountGate | null {
  return gate;
}
