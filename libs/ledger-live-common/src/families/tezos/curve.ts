import type { AddressCurve, GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";
import type { Curve } from "./types";

const SECP256K1: Curve = 0x01;
const ED25519: Curve = 0x00;

// Only the tezosSecp256k1 (tz2) mode derives a 3-level hardened path 44'/1729'/<account>'.
const SECP256K1_PATH = /^(?:m\/)?44['hH]\/1729['hH]\/\d+['hH]$/;

export function curveFromAccountPath(path: string): AddressCurve {
  return SECP256K1_PATH.test(path) ? "secp256k1" : "ed25519";
}

// An explicit curve covers paths shared by several curves, like the seed probe 44'/1729'/0'.
export function curveForPath(
  path: string,
  curve: AddressCurve = curveFromAccountPath(path),
): Curve {
  return curve === "secp256k1" ? SECP256K1 : ED25519;
}

// Legacy callers that still pass a derivation mode keep the curve it always meant.
export function requestedCurve({
  curve,
  derivationMode,
}: Pick<GetAddressOptions, "curve" | "derivationMode">): AddressCurve | undefined {
  if (curve) return curve;
  if (derivationMode === undefined) return undefined;
  return derivationMode === "tezosSecp256k1" ? "secp256k1" : "ed25519";
}
