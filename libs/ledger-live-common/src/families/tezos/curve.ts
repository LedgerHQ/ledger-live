import type { Curve } from "./types";

const ED25519 = 0x00 satisfies Curve;
const SECP256K1 = 0x01 satisfies Curve;
const TZ2_ACCOUNT_PATH = /^(?:m\/)?44['hH]\/1729['hH]\/\d+['hH]$/;

export function curveForDerivationMode(derivationMode?: string): Curve {
  return derivationMode === "tezosSecp256k1" ? SECP256K1 : ED25519;
}

/** The mode wins when given: the seed identifier path 44'/1729'/0' is shared by every mode. */
export function getTezosCurve(path: string, derivationMode?: string): Curve {
  if (derivationMode !== undefined) return curveForDerivationMode(derivationMode);
  return TZ2_ACCOUNT_PATH.test(path) ? SECP256K1 : ED25519;
}
