import type { CraftedAccountTransaction, JsonValue } from "@ledgerhq/account-module-framework";

export class CraftedNotReadableError extends Error {
  override name = "CraftedNotReadableError";
}

type Tagged = { $bigint: string } | { $date: string } | { $map: [JsonValue, JsonValue][] };

const isTagged = (value: unknown): value is Tagged =>
  typeof value === "object" &&
  value !== null &&
  Object.keys(value).length === 1 &&
  ("$bigint" in value || "$date" in value || "$map" in value);

function encode(value: unknown): JsonValue {
  if (typeof value === "bigint") return { $bigint: value.toString() };
  if (value instanceof Date) return { $date: value.toISOString() };
  if (Array.isArray(value)) return value.map(encode);
  if (value instanceof Map) {
    return { $map: [...value.entries()].map(([key, entry]) => [encode(key), encode(entry)]) };
  }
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
    if ("$bigint" in value) return BigInt(value.$bigint);
    if ("$date" in value) return new Date(value.$date);
    return new Map(value.$map.map(([key, entry]) => [decode(key), decode(entry)]));
  }
  if (Array.isArray(value)) return value.map(decode);
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, decode(entry)]));
  }
  return value;
}

/** A crafted transaction as JSON, so it can travel between calls or survive a restart. */
export const encodeCrafted = (crafted: CraftedAccountTransaction): JsonValue => encode(crafted);

/** The crafted transaction `encodeCrafted` wrote. */
export function decodeCrafted(json: unknown): CraftedAccountTransaction {
  const crafted = decode(json);
  if (
    typeof crafted !== "object" ||
    crafted === null ||
    !("transaction" in crafted) ||
    typeof crafted.transaction !== "string"
  ) {
    throw new CraftedNotReadableError("Not a crafted transaction");
  }
  return crafted as CraftedAccountTransaction;
}
