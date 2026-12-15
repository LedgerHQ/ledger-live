import type { Curve } from "./types";

const SECP256K1: Curve = 0x01;
const ED25519: Curve = 0x00;

// Only the tezosSecp256k1 (tz2) mode derives a 3-level hardened path 44'/1729'/<account>'.
const SECP256K1_PATH = /^(?:m\/)?44['hH]\/1729['hH]\/\d+['hH]$/;
const OTHER_TEZOS_PATH = /^(?:m\/)?44['hH]\/1729['hH]\//;

export function curveForPath(path: string, derivationMode?: string): Curve {
  if (SECP256K1_PATH.test(path)) return SECP256K1;
  if (OTHER_TEZOS_PATH.test(path)) return ED25519;
  return derivationMode === "tezosSecp256k1" ? SECP256K1 : ED25519;
}
