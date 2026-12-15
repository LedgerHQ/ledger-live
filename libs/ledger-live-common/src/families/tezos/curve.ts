import type { Curve } from "./types";

const SECP256K1: Curve = 0x01;
const ED25519: Curve = 0x00;

// Only the tezosSecp256k1 (tz2) mode derives a 3-level hardened path 44'/1729'/<account>'.
const SECP256K1_PATH = /^(?:m\/)?44['hH]\/1729['hH]\/\d+['hH]$/;

export const curveForPath = (path: string): Curve =>
  SECP256K1_PATH.test(path) ? SECP256K1 : ED25519;
