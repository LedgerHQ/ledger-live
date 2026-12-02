import { classifyZcashRecipient } from "./utils/address";
import { zcashNetworkOf } from "./utils/network";

/**
 * Data-minimization predicate (`ShieldedPrimitives.needsViewingKey`): returns `true`
 * when the send touches a shielded pool (spends from a shielded pool or pays a
 * shielded recipient), and `false` for a pure transparent send so no UFVK is
 * attached to `intent.data`.
 */
export function needsViewingKey(
  currencyId: string,
  intent: { pool?: string; recipient?: string },
): boolean {
  if (intent.pool === "ironwood" || intent.pool === "shielded") return true;
  if (!intent.recipient) return false;
  const cls = classifyZcashRecipient(intent.recipient, zcashNetworkOf(currencyId));
  return !("error" in cls) && cls.recipientType === "private";
}
