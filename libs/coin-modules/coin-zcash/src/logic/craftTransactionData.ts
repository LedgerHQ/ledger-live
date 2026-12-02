import type { ZcashIntent, ZcashTxData } from "./utils/intent";

/**
 * The intent's Zcash payload. It is built from the account by the caller
 * (`bridge/intentData.ts`), not derived from the rest of the intent: an intent
 * without one describes a transparent send with nothing to spend.
 */
export function craftTransactionData(intent: Partial<Pick<ZcashIntent, "data">>): ZcashTxData {
  return intent.data ?? { type: "zcash", transferType: "transparent" };
}
