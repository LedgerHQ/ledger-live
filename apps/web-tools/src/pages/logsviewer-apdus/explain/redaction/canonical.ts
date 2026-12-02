import { decodeBase58 } from "./base58";
import { parseHex, toHex } from "./hex";
import type { Canonical } from "./types";

const PREFIXED_HEX = /^0x((?:[0-9a-fA-F]{2})+)$/;
const BARE_HEX = /^(?:[0-9a-fA-F]{2}){8,}$/;
const BASE58_SHAPE = /^[1-9A-HJ-NP-Za-km-z]{25,111}$/;
const BECH32_SHAPE = /^[a-z]{1,83}1[02-9ac-hj-np-z]{6,}$/;
const MAX_INDEXED_BYTES = 4096;

const isByteValue = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 255;

const isUint8Array = (value: unknown): value is Uint8Array =>
  Object.prototype.toString.call(value) === "[object Uint8Array]";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export const canonicalBytes = (bytes: Uint8Array): Canonical => ({
  domain: "bytes",
  bytes: Uint8Array.from(bytes),
  display: `0x${toHex(bytes)}`,
});

export function canonicalText(text: string): Canonical {
  const bytes = new Uint8Array(text.length * 2);
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    bytes[index * 2] = code >> 8;
    bytes[index * 2 + 1] = code & 0xff;
  }
  return { domain: "text", bytes, display: text };
}

function fromByteList(values: readonly unknown[]): Canonical | null {
  if (values.length === 0 || values.length > MAX_INDEXED_BYTES) return null;
  if (!values.every(isByteValue)) return null;
  return canonicalBytes(Uint8Array.from(values));
}

function fromIndexMap(record: Record<string, unknown>): Canonical | null {
  const keys = Object.keys(record);
  if (keys.length === 0 || keys.length > MAX_INDEXED_BYTES) return null;
  const values: unknown[] = [];
  for (let index = 0; index < keys.length; index++) {
    const key = String(index);
    if (!Object.prototype.hasOwnProperty.call(record, key)) return null;
    values.push(record[key]);
  }
  return fromByteList(values);
}

function fromExportedBytes(record: Record<string, unknown>): Canonical | null {
  const hex = record.hex;
  if (typeof hex !== "string") return null;
  const match = PREFIXED_HEX.exec(hex);
  const bytes = match ? parseHex(match[1]) : null;
  return bytes ? canonicalBytes(bytes) : null;
}

export function canonicaliseString(text: string): Canonical {
  const prefixed = PREFIXED_HEX.exec(text);
  if (prefixed) return canonicalBytes(parseHex(prefixed[1]) as Uint8Array);
  if (BARE_HEX.test(text)) return canonicalBytes(parseHex(text) as Uint8Array);
  if (BASE58_SHAPE.test(text)) return canonicalBytes(decodeBase58(text) as Uint8Array);
  const lower = text.toLowerCase();
  const isBech32 = BECH32_SHAPE.test(lower) && (text === lower || text === text.toUpperCase());
  return canonicalText(isBech32 ? lower : text);
}

export function canonicalise(value: unknown): Canonical | null {
  if (typeof value === "string") return canonicaliseString(value);
  if (isUint8Array(value)) return canonicalBytes(value);
  if (Array.isArray(value)) return fromByteList(value);
  if (!isRecord(value)) return null;
  return "hex" in value ? fromExportedBytes(value) : fromIndexMap(value);
}
