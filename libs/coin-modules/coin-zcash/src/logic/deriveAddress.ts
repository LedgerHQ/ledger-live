import bs58 from "bs58";
import { ripemd160 } from "@noble/hashes/legacy";
import { sha256 } from "@noble/hashes/sha2";
import { zcashNetworkOf } from "./utils/network";
import { accountPubkeyFromXpub, transparentPubkeyAt } from "./utils/transparentKeys";

/** Zcash P2PKH version bytes: `t1…` on mainnet (and regtest, by design), `tm…` on testnet. */
const P2PKH_VERSION = { mainnet: [0x1c, 0xb8], testnet: [0x1d, 0x25] } as const;

/**
 * The transparent address of an account key at `<chain>/<index>` (ADR-064's UTXO
 * port, `deriveAddress`): BIP32 public derivation from the account xpub, then
 * Zcash's Base58Check P2PKH encoding. Zcash has one derivation mode, legacy P2PKH.
 */
export async function deriveAddress(
  currencyId: string,
  request: { key: string; derivationMode: string; chain: number; index: number },
): Promise<string> {
  if (request.derivationMode !== "" && request.derivationMode !== "legacy") {
    throw new Error(`Zcash has no derivation mode ${request.derivationMode}`);
  }
  const pubkey = transparentPubkeyAt(
    accountPubkeyFromXpub(request.key),
    request.chain,
    request.index,
  );
  const payload = Buffer.concat([
    Buffer.from(P2PKH_VERSION[zcashNetworkOf(currencyId)]),
    Buffer.from(ripemd160(sha256(Buffer.from(pubkey, "hex")))),
  ]);
  const checksum = Buffer.from(sha256(sha256(payload))).subarray(0, 4);
  return bs58.encode(Buffer.concat([payload, checksum]));
}
