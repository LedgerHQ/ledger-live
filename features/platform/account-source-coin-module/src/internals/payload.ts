import { decodeCrafted, encodeCrafted } from "@features/platform-coin-modules";
import type { CraftedAccountTransaction, JsonValue } from "@ledgerhq/account-module-framework";

export class PayloadNotReadableError extends Error {
  override name = "PayloadNotReadableError";
}

/** What the source keeps in a `PreparedTransaction` payload: JSON, so a preparation survives a restart. */
export type PreparedPayload = { readonly crafted: JsonValue };

/** What the source keeps in a `SignedTransaction` payload: the signed transaction and what it signed. */
export type SignedPayload = { readonly unsigned: string; readonly signed: string };

export const toPreparedPayload = (crafted: CraftedAccountTransaction): PreparedPayload => ({
  crafted: encodeCrafted(crafted),
});

export function craftedOf(payload: unknown): CraftedAccountTransaction {
  if (typeof payload !== "object" || payload === null || !("crafted" in payload)) {
    throw new PayloadNotReadableError("Not a payload of the coin-module source");
  }
  return decodeCrafted(payload.crafted);
}

export function signedOf(payload: unknown): SignedPayload {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("unsigned" in payload) ||
    !("signed" in payload) ||
    typeof payload.unsigned !== "string" ||
    typeof payload.signed !== "string"
  ) {
    throw new PayloadNotReadableError("Not a signature of the coin-module source");
  }
  return { unsigned: payload.unsigned, signed: payload.signed };
}
