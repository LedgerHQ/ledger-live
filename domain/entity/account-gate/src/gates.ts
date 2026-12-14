import type { AccountGate, AccountGateResult, AssetGate, AssetGateResult } from "./schema";

/** What stops the account receiving: its onboarding first, then the asset gate. */
export function receiveGate(
  { gate }: AccountGateResult,
  asset?: AssetGateResult,
): AccountGate | AssetGate | null {
  if (gate) return gate;
  return asset?.gate ?? null;
}

/** What stops the account sending, whatever the asset. */
export function sendGate({ gate }: AccountGateResult): AccountGate | null {
  return gate;
}
