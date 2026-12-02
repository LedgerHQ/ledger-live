import type { BlockReason, PathLevelClass, PlaceholderClass, SecretDomain } from "./types";

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const TAG_BYTES = 5;
const TAG_CHARS = 8;
const BITS_PER_CHAR = 5;

const VALUE_PLACEHOLDER_SOURCE = String.raw`\[[A-Z][A-Za-z]{1,15}#[0-9A-HJKMNP-TV-Z]{8}:REDACTED (?:bytes|chars)=\d{1,7}\]`;
const LEVEL_PLACEHOLDER_SOURCE = String.raw`\[(?:Purpose|Coin|Acct|Chg|Idx|Lvl(?:[6-9]|10))#[0-9A-HJKMNP-TV-Z]{8}\]`;
const BLOCKED_PLACEHOLDER_SOURCE = String.raw`\[BLOCKED:[A-Za-z]{2,24}\]`;

export const placeholderPattern = (): RegExp =>
  new RegExp(
    `${VALUE_PLACEHOLDER_SOURCE}|${LEVEL_PLACEHOLDER_SOURCE}|${BLOCKED_PLACEHOLDER_SOURCE}`,
    "g",
  );

export function crockfordTag(digest: Uint8Array): string {
  let value = 0;
  for (let index = 0; index < TAG_BYTES; index++) value = value * 256 + digest[index];
  let tag = "";
  for (let index = TAG_CHARS - 1; index >= 0; index--) {
    tag += CROCKFORD[Math.floor(value / 2 ** (BITS_PER_CHAR * index)) % 32];
  }
  return tag;
}

export const formatValuePlaceholder = (
  cls: PlaceholderClass,
  tag: string,
  domain: SecretDomain,
  size: number,
): string => `[${cls}#${tag}:REDACTED ${domain === "bytes" ? "bytes" : "chars"}=${size}]`;

export const formatLevelPlaceholder = (cls: PathLevelClass, tag: string): string =>
  `[${cls}#${tag}]`;

export const formatBlocked = (reason: BlockReason): string => `[BLOCKED:${reason}]`;
