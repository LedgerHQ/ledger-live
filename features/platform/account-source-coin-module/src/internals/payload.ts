import type { CraftedAccountTransaction, JsonValue } from "@ledgerhq/account-module-framework";

export class PayloadNotReadableError extends Error {
  override name = "PayloadNotReadableError";
}

type Tagged = { $bigint: string } | { $date: string };

const isTagged = (value: unknown): value is Tagged =>
  typeof value === "object" &&
  value !== null &&
  Object.keys(value).length === 1 &&
  ("$bigint" in value || "$date" in value);

function encode(value: unknown): JsonValue {
  if (typeof value === "bigint") return { $bigint: value.toString() };
  if (value instanceof Date) return { $date: value.toISOString() };
  if (Array.isArray(value)) return value.map(encode);
  if (value instanceof Map) throw new PayloadNotReadableError("A Map cannot be kept in a payload");
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entry]) => entry !== undefined)
        .map(([key, entry]) => [key, encode(entry)]),
    );
  }
  if (value === undefined) return null;
  return value as JsonValue;
}

function decode(value: unknown): unknown {
  if (isTagged(value)) {
    return "$bigint" in value ? BigInt(value.$bigint) : new Date(value.$date);
  }
  if (Array.isArray(value)) return value.map(decode);
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, decode(entry)]));
  }
  return value;
}

/** What the source keeps in a `PreparedTransaction` payload: JSON, so a preparation survives a restart. */
export type PreparedPayload = { readonly crafted: JsonValue };

/** What the source keeps in a `SignedTransaction` payload: the signed transaction and what it signed. */
export type SignedPayload = { readonly unsigned: string; readonly signed: string };

export const toPreparedPayload = (crafted: CraftedAccountTransaction): PreparedPayload => ({
  crafted: encode(crafted),
});

export function craftedOf(payload: unknown): CraftedAccountTransaction {
  if (typeof payload !== "object" || payload === null || !("crafted" in payload)) {
    throw new PayloadNotReadableError("Not a payload of the coin-module source");
  }
  const crafted = decode(payload.crafted);
  if (
    typeof crafted !== "object" ||
    crafted === null ||
    !("transaction" in crafted) ||
    typeof crafted.transaction !== "string"
  ) {
    throw new PayloadNotReadableError("The payload holds no crafted transaction");
  }
  return crafted as CraftedAccountTransaction;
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
