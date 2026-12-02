import { CRYPTO_CURRENCIES_REGISTRY } from "@domain/entity-currency-crypto";
import { readUintBE } from "./hex";
import type { PNode, PathLevelClass, PathSegment } from "./types";

const HARDENED_OFFSET = 0x80000000;
const MAX_LEVELS = 10;
const LEVEL_BYTES = 4;
const LITERAL_PURPOSES: ReadonlySet<number> = new Set([44, 48, 49, 84, 86, 1852]);
const BIP44_PURPOSES: ReadonlySet<number> = new Set([44, 49, 84, 86]);
const LEVEL_CLASSES: readonly PathLevelClass[] = [
  "Purpose",
  "Coin",
  "Acct",
  "Chg",
  "Idx",
  "Lvl6",
  "Lvl7",
  "Lvl8",
  "Lvl9",
  "Lvl10",
];
const KNOWN_COIN_TYPES: ReadonlySet<number> = new Set(
  Object.values(CRYPTO_CURRENCIES_REGISTRY).map(currency => currency.coinType),
);
const BIP44_LEVELS = 5;
const CHANGE_LEVEL_INDEX = 3;
const LITERAL_CHANGES: ReadonlySet<number> = new Set([0, 1]);

export type ParsedPath = Readonly<{ levels: readonly number[]; end: number }>;

export function parsePath(data: Uint8Array, offset: number): ParsedPath | null {
  if (offset >= data.length) return null;
  const count = data[offset];
  const end = offset + 1 + LEVEL_BYTES * count;
  if (count < 1 || count > MAX_LEVELS || end > data.length) return null;
  const levels = Array.from({ length: count }, (_, index) =>
    readUintBE(data, offset + 1 + LEVEL_BYTES * index, LEVEL_BYTES),
  );
  return { levels, end };
}

const isHardened = (value: number): boolean => value >= HARDENED_OFFSET;

const unhardened = (value: number): number => (isHardened(value) ? value - HARDENED_OFFSET : value);

const hardenedMark = (value: number): string => (isHardened(value) ? "'" : "");

function isCanonicalBip44(levels: readonly number[]): boolean {
  return (
    levels.length === BIP44_LEVELS &&
    isHardened(levels[0]) &&
    isHardened(levels[1]) &&
    isHardened(levels[2]) &&
    !isHardened(levels[3]) &&
    BIP44_PURPOSES.has(unhardened(levels[0]))
  );
}

const isLiteralPurpose = (value: number): boolean =>
  isHardened(value) && LITERAL_PURPOSES.has(unhardened(value));

function isLiteralLevel(levels: readonly number[], index: number, canonical: boolean): boolean {
  const value = levels[index];
  if (index === 0) return isLiteralPurpose(value);
  if (index === 1) {
    return (
      isLiteralPurpose(levels[0]) && isHardened(value) && KNOWN_COIN_TYPES.has(unhardened(value))
    );
  }
  if (index === CHANGE_LEVEL_INDEX) return canonical && LITERAL_CHANGES.has(value);
  return false;
}

function segmentAt(levels: readonly number[], index: number, canonical: boolean): PathSegment {
  const value = levels[index];
  if (isLiteralLevel(levels, index, canonical)) {
    return { kind: "literal", text: `${unhardened(value)}${hardenedMark(value)}` };
  }
  return {
    kind: "level",
    cls: LEVEL_CLASSES[index],
    level: index + 1,
    value: unhardened(value),
    hardened: isHardened(value),
  };
}

export function renderPath(levels: readonly number[]): PNode {
  const canonical = isCanonicalBip44(levels);
  return {
    t: "path",
    segments: levels.map((_, index) => segmentAt(levels, index, canonical)),
  };
}
