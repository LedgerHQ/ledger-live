import Base from "./base";
import { InvalidAddress } from "../errors";
import * as bjs from "bitcoinjs-lib";
import bs58check from "bs58check";
import { blake256 as nobleBlake256 } from "@noble/hashes/blake1.js";
import { ripemd160 } from "@noble/hashes/legacy.js";
import bs58 from "bs58";
import type { BitcoinJS } from "coininfo";
import BIP32 from "./bip32";

class Decred extends Base {
  constructor({ network }: { network: BitcoinJS }) {
    super({ network });
    this.network.dustThreshold = 10000;
    this.network.dustPolicy = "FIXED";
    this.network.usesTimestampedTransaction = false;
  }
  static blake256(buffer: Buffer): Buffer {
    let b = buffer;
    if (buffer instanceof Uint8Array) {
      b = Buffer.from(buffer);
    }
    return Buffer.from(nobleBlake256(b));
  }

  // refer to decred spec https://devdocs.decred.org/developer-guides/addresses/
  static getAddressFromPk(publicKey: Buffer): string {
    const prefix = Buffer.from("073f", "hex");
    const pkhash = Buffer.concat([prefix, Buffer.from(ripemd160(Decred.blake256(publicKey)))]);
    const checksum = Decred._blake256x2(pkhash).slice(0, 4);
    return bs58.encode(Buffer.concat([pkhash, checksum]));
  }

  static readonly _blake256x2 = (buffer: Buffer): Buffer =>
    Decred.blake256(Decred.blake256(buffer));
  static decodeBase58Check(str: string): Buffer {
    const buffer = Buffer.from(bs58.decode(str));
    const payload = buffer.subarray(0, -4);
    const checksum = Decred._blake256x2(payload).subarray(0, 4);
    if (!checksum.equals(buffer.subarray(-4))) {
      throw new Error("Invalid checksum");
    }
    return payload;
  }

  toOutputScript(address: string): Buffer {
    if (!this.validateAddress(address)) {
      throw new InvalidAddress();
    }
    const decodeBase58 = Decred.decodeBase58Check(address);
    const prefix = address.toLocaleUpperCase().substring(0, 2);
    if (prefix === "DC") {
      return Buffer.from(bjs.payments.p2sh({ hash: decodeBase58.slice(2) }).output ?? []);
    } else if (prefix === "DE" || prefix === "DS") {
      return Buffer.from(bjs.payments.p2pkh({ hash: decodeBase58.slice(2) }).output ?? []);
    }
    throw new InvalidAddress();
  }

  validateAddress(address: string): boolean {
    if (address.length < 25 || address.length > 36) {
      return false;
    }
    try {
      Decred.decodeBase58Check(address);
    } catch {
      return false;
    }
    return true;
  }

  // get address given an address type
  async customGetAddress(
    _derivationMode: string,
    xpub: string,
    account: number,
    index: number,
  ): Promise<string> {
    let buffer: Buffer;
    try {
      buffer = Decred.decodeBase58Check(xpub);
    } catch {
      buffer = Buffer.from(bs58check.decode(xpub));
    }
    const depth = buffer[4];
    const i = buffer.readUInt32BE(9);
    const chainCode = buffer.slice(13, 45);
    const X = buffer.slice(45, 78);
    const hd = new BIP32(X, chainCode, this.network, depth, i);
    const publicKey = (await (await hd.derive(account)).derive(index)).publicKey;
    return Decred.getAddressFromPk(publicKey);
  }
}

export default Decred;
