import bs58 from "bs58";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { hmac } from "@noble/hashes/hmac";
import { sha256, sha512 } from "@noble/hashes/sha2";

const hash256 = (data: Uint8Array): Buffer => Buffer.from(sha256(sha256(data)));

/**
 * The compressed pubkey at `<scope>/<index>` under the account, from the
 * account-level transparent pubkey (`m/44'/133'/account'`, hex chain code ‖
 * compressed key, as `accountPubkeyFromXpub` returns it): BIP32
 * public derivation, two non-hardened steps. It is what wallet-btc's
 * `getPubkeyAt` returns for the same xpub, without reaching for wallet-btc.
 */
export function transparentPubkeyAt(accountPubkey: string, scope: number, index: number): string {
  if (!/^[0-9a-f]{130}$/i.test(accountPubkey)) {
    throw new Error("the account pubkey must be 65 bytes of hex (chain code ‖ compressed key)");
  }
  let chainCode = Uint8Array.from(Buffer.from(accountPubkey.slice(0, 64), "hex"));
  let point = secp256k1.Point.fromHex(accountPubkey.slice(64));
  for (const step of [scope, index]) {
    if (!Number.isInteger(step) || step < 0 || step >= 0x80000000) {
      throw new Error(`not a non-hardened derivation step: ${step}`);
    }
    const data = new Uint8Array(37);
    data.set(point.toBytes(true), 0);
    new DataView(data.buffer).setUint32(33, step, false);
    const digest = hmac(sha512, chainCode, data);
    const tweak = BigInt("0x" + Buffer.from(digest.subarray(0, 32)).toString("hex"));
    point = point.add(secp256k1.Point.BASE.multiply(tweak));
    chainCode = digest.slice(32);
  }
  return Buffer.from(point.toBytes(true)).toString("hex");
}

/**
 * Extract the account-level transparent key material from an xpub: the 32-byte
 * chain code followed by the 33-byte compressed public key, hex-encoded.
 *
 * These 65 bytes are what a ZIP-316 UFVK carries as its transparent (P2PKH)
 * item, and all the PCZT builder needs to derive the internal change address and
 * to verify each transparent input's signing path. Deriving them from the xpub
 * the account already holds is what lets a transparent send proceed without a
 * UFVK, whose export costs a device confirmation.
 *
 * The BIP-32 metadata dropped here (version, depth, parent fingerprint, child
 * number) plays no part in child derivation, and a UFVK does not preserve it
 * either.
 *
 * wallet-btc reads the same two fields at the same offsets on its way to a
 * derived child key (`crypto/base.ts`'s `getPubkeyAt`), but exposes neither them
 * nor the account-level pair, hence this local reader — the counterpart of
 * `signer/xpub.ts`'s `composeXpub`, which produces the xpub in the first place.
 */
export function accountPubkeyFromXpub(xpub: string): string {
  const decoded = Buffer.from(bs58.decode(xpub));
  // 4 version + 1 depth + 4 fingerprint + 4 child number + 32 chain code
  // + 33 key + 4 checksum.
  if (decoded.length !== 82) {
    throw new Error(`Unexpected xpub length: expected 82 bytes, got ${decoded.length}`);
  }
  if (!hash256(decoded.subarray(0, 78)).subarray(0, 4).equals(decoded.subarray(78))) {
    throw new Error("Invalid xpub: checksum mismatch");
  }
  const publicKey = decoded.subarray(45, 78);
  if (publicKey[0] !== 0x02 && publicKey[0] !== 0x03) {
    throw new Error(
      `Invalid xpub: expected a compressed public key (0x02/0x03 prefix), got 0x${publicKey[0]
        .toString(16)
        .padStart(2, "0")}`,
    );
  }
  return decoded.subarray(13, 78).toString("hex");
}
