import bs58 from "bs58";
import { sha256 } from "@noble/hashes/sha2";
import { classifyZcashRecipient } from "./address";
import { zcashNetworkOf, type ZcashNetwork } from "./network";

const TRANSPARENT_VERSION_PREFIXES: Record<
  ZcashNetwork,
  ReadonlyArray<readonly [number, number]>
> = {
  // mainnet: t1 (P2PKH = 0x1CB8), t3 (P2SH = 0x1CBD)
  mainnet: [
    [0x1c, 0xb8],
    [0x1c, 0xbd],
  ],
  // testnet: tm (P2PKH = 0x1D25), t2 (P2SH = 0x1CBA)
  testnet: [
    [0x1d, 0x25],
    [0x1c, 0xba],
  ],
};

/**
 * Validates a Zcash recipient address for the network of `currencyId`: a valid
 * transparent address (t1/t3, or tm/t2 on testnet, checked via Base58Check) OR
 * a valid ZIP-316 Unified Address carrying an Orchard receiver or, without one,
 * a transparent receiver (checked via classifyZcashRecipient). Sapling-only,
 * malformed and other-network addresses are rejected.
 */
export function isValidZcashAddress(address: string, currencyId: string = "zcash"): boolean {
  if (!address) return false;

  // A transparent address is settled by the Base58Check verdict, which verifies
  // the checksum. Falling through to the classifier instead would accept a
  // mistyped t-address: it reads the ZIP-316 prefix, not the checksum.
  if (address.startsWith("t")) return isTransparentZcashAddress(address, currencyId);

  const cls = classifyZcashRecipient(address, zcashNetworkOf(currencyId));
  return !("error" in cls);
}

/**
 * Base58Check verification for a Zcash transparent address:
 * 2-byte network/kind prefix + 20-byte hash160 + 4-byte double-SHA256 checksum.
 */
function isTransparentZcashAddress(address: string, currencyId: string): boolean {
  if (!address) return false;

  let decoded: Uint8Array;
  try {
    decoded = bs58.decode(address);
  } catch {
    return false;
  }

  if (decoded.length !== 26) return false;

  const network = zcashNetworkOf(currencyId);
  const prefixes = TRANSPARENT_VERSION_PREFIXES[network];
  const prefixMatch = prefixes.some(([b0, b1]) => decoded[0] === b0 && decoded[1] === b1);
  if (!prefixMatch) return false;

  const payload = decoded.slice(0, 22);
  const checksum = sha256(sha256(payload));
  for (let i = 0; i < 4; i++) {
    if (decoded[22 + i] !== checksum[i]) return false;
  }
  return true;
}

/**
 * The `CurrencyBridge` entry point (see bridge/index.ts). The network comes
 * from `parameters.currencyId`, mainnet when absent.
 */
export async function validateAddress(
  address: string,
  parameters?: Partial<{ currencyId: string; networkId: number }>,
): Promise<boolean> {
  return isValidZcashAddress(address, parameters?.currencyId ?? "zcash");
}
