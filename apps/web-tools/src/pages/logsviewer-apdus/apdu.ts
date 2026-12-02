import { APP_AND_VERSION_FORMAT } from "./constants";
import type { ParsedApdu, ParsedResponse } from "./types";

const HEX_BYTE = /^([0-9a-f]{2})+$/;

export function normalizeHex(value: string): string | undefined {
  const compact = value.replace(/\s+/g, "").toLowerCase().replace(/^0x/, "");
  return HEX_BYTE.test(compact) ? compact : undefined;
}

export function hexToBytes(hex: string): number[] {
  const bytes: number[] = [];
  for (let offset = 0; offset < hex.length; offset += 2) {
    bytes.push(parseInt(hex.slice(offset, offset + 2), 16));
  }
  return bytes;
}

export function byteToHex(byte: number): string {
  return byte.toString(16).padStart(2, "0");
}

export function parseApdu(hex: string): ParsedApdu | undefined {
  const bytes = hexToBytes(hex);
  if (bytes.length < 4) return undefined;
  const [cla, ins, p1, p2] = bytes;
  return {
    cla,
    ins,
    p1,
    p2,
    data: bytes.length >= 5 ? bytes.slice(5) : [],
    key: `${byteToHex(cla)}${byteToHex(ins)}`,
  };
}

export function parseResponse(hex: string): ParsedResponse | undefined {
  const bytes = hexToBytes(hex);
  if (bytes.length < 2) return undefined;
  return { data: bytes.slice(0, -2), statusWord: hex.slice(-4) };
}

export function ascii(bytes: readonly number[]): string {
  return String.fromCharCode(...bytes);
}

export function readLengthValue(
  bytes: readonly number[],
  offset: number,
): { value: number[]; next: number } | undefined {
  if (offset >= bytes.length) return undefined;
  const length = bytes[offset];
  const next = offset + 1 + length;
  if (next > bytes.length) return undefined;
  return { value: bytes.slice(offset + 1, next), next };
}

export function parseAppAndVersion(
  data: readonly number[],
): { name: string; version: string } | undefined {
  if (data[0] !== APP_AND_VERSION_FORMAT) return undefined;
  const name = readLengthValue(data, 1);
  if (!name) return undefined;
  const version = readLengthValue(data, name.next);
  if (!version) return undefined;
  return { name: ascii(name.value), version: ascii(version.value) };
}
