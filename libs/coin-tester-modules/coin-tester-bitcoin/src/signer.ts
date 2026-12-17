import { splitTransaction } from "@ledgerhq/hw-app-btc/splitTransaction";
import { BitcoinAddress, BitcoinSigner, CreateTransaction } from "@ledgerhq/coin-bitcoin/signer";
import { generateMnemonic, mnemonicToSeed } from "bip39";
import { BIP32Factory } from "bip32";
import * as bitcoin from "bitcoinjs-lib";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { serializeTransaction } from "@ledgerhq/hw-app-btc/serializeTransaction";
import { BufferReader } from "@ledgerhq/psbtv2";

// ECC wrapper for @noble/curves/secp256k1 to be compatible with BIP32Factory
const eccWrapper = {
  isPoint(point: Uint8Array | Buffer): boolean {
    try {
      const pointBytes = point instanceof Buffer ? new Uint8Array(point) : point;
      if (pointBytes.length !== 33 && pointBytes.length !== 65) return false;
      secp256k1.Point.fromBytes(pointBytes);
      return true;
    } catch {
      return false;
    }
  },

  isPrivate(privateKey: Uint8Array | Buffer): boolean {
    try {
      const keyBytes = privateKey instanceof Buffer ? new Uint8Array(privateKey) : privateKey;
      if (keyBytes.length !== 32) return false;
      return secp256k1.utils.isValidSecretKey(keyBytes);
    } catch {
      return false;
    }
  },

  pointFromScalar(privateKey: Uint8Array | Buffer, compressed = true): Uint8Array | null {
    try {
      const keyBytes = privateKey instanceof Buffer ? new Uint8Array(privateKey) : privateKey;
      if (!this.isPrivate(keyBytes)) return null;
      return secp256k1.getPublicKey(keyBytes, compressed);
    } catch {
      return null;
    }
  },

  pointAddScalar(
    point: Uint8Array | Buffer,
    scalar: Uint8Array | Buffer,
    compressed?: boolean,
  ): Uint8Array | null {
    try {
      const pointBytes = point instanceof Buffer ? new Uint8Array(point) : point;
      const scalarBytes = scalar instanceof Buffer ? new Uint8Array(scalar) : scalar;

      if (!this.isPoint(pointBytes) || !this.isPrivate(scalarBytes)) return null;

      const p = secp256k1.Point.fromBytes(pointBytes);
      const scalarBigInt = bytesToBigInt(scalarBytes);
      const scalarPoint = secp256k1.Point.BASE.multiply(scalarBigInt);
      const result = p.add(scalarPoint);

      const isCompressed = compressed !== undefined ? compressed : pointBytes.length === 33;
      return result.toBytes(isCompressed);
    } catch {
      return null;
    }
  },

  privateAdd(privateKey: Uint8Array | Buffer, scalar: Uint8Array | Buffer): Uint8Array | null {
    try {
      const keyBytes = privateKey instanceof Buffer ? new Uint8Array(privateKey) : privateKey;
      const scalarBytes = scalar instanceof Buffer ? new Uint8Array(scalar) : scalar;

      if (!this.isPrivate(keyBytes) || !this.isPrivate(scalarBytes)) return null;

      const keyBigInt = bytesToBigInt(keyBytes);
      const scalarBigInt = bytesToBigInt(scalarBytes);
      const CURVE_ORDER = BigInt(
        "0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141",
      );
      const result = (keyBigInt + scalarBigInt) % CURVE_ORDER;

      if (result === 0n) return null;

      return bigIntToBytes(result);
    } catch {
      return null;
    }
  },

  pointMultiply(
    point: Uint8Array | Buffer,
    scalar: Uint8Array | Buffer,
    compressed?: boolean,
  ): Uint8Array | null {
    try {
      const pointBytes = point instanceof Buffer ? new Uint8Array(point) : point;
      const scalarBytes = scalar instanceof Buffer ? new Uint8Array(scalar) : scalar;

      if (!this.isPoint(pointBytes) || !this.isPrivate(scalarBytes)) return null;

      const p = secp256k1.Point.fromBytes(pointBytes);
      const scalarBigInt = bytesToBigInt(scalarBytes);
      const result = p.multiply(scalarBigInt);

      const isCompressed = compressed !== undefined ? compressed : pointBytes.length === 33;
      return result.toBytes(isCompressed);
    } catch {
      return null;
    }
  },

  pointCompress(point: Uint8Array | Buffer, compressed = true): Uint8Array {
    const pointBytes = point instanceof Buffer ? new Uint8Array(point) : point;
    const p = secp256k1.Point.fromBytes(pointBytes);
    return p.toBytes(compressed);
  },

  isPointCompressed(point: Uint8Array | Buffer): boolean {
    return point.length === 33;
  },

  // Additional utilities for compatibility with TinySecp256k1Interface
  sign(hash: Uint8Array | Buffer, privateKey: Uint8Array | Buffer): Uint8Array {
    const hashBytes = hash instanceof Buffer ? new Uint8Array(hash) : hash;
    const keyBytes = privateKey instanceof Buffer ? new Uint8Array(privateKey) : privateKey;
    return secp256k1.sign(hashBytes, keyBytes, { prehash: false });
  },

  verify(
    hash: Uint8Array | Buffer,
    publicKey: Uint8Array | Buffer,
    signature: Uint8Array | Buffer,
  ): boolean {
    try {
      const hashBytes = hash instanceof Buffer ? new Uint8Array(hash) : hash;
      const pubKeyBytes = publicKey instanceof Buffer ? new Uint8Array(publicKey) : publicKey;
      const sigBytes = signature instanceof Buffer ? new Uint8Array(signature) : signature;
      return secp256k1.verify(sigBytes, hashBytes, pubKeyBytes, { prehash: false });
    } catch {
      return false;
    }
  },
};

// Helper functions for bigint conversion
function bytesToBigInt(bytes: Uint8Array): bigint {
  const hex = Array.from(bytes)
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
  return BigInt("0x" + hex);
}

function bigIntToBytes(value: bigint): Uint8Array {
  const hex = value.toString(16).padStart(64, "0");
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function readUint64LE(buffer: Buffer, offset = 0): number {
  const low = buffer.readUInt32LE(offset);
  const high = buffer.readUInt32LE(offset + 4);
  return high * 0x100000000 + low;
}

function getXpub(seed: Buffer, path: string): Promise<string> {
  const bip32 = BIP32Factory(eccWrapper);
  const root = bip32.fromSeed(seed, bitcoin.networks.regtest);
  const node = root.derivePath(path);
  const xpub = node.neutered().toBase58();

  return Promise.resolve(xpub);
}

function getPublicKey(seed: Buffer, path: string): Promise<BitcoinAddress> {
  const bip32 = BIP32Factory(eccWrapper);
  const root = bip32.fromSeed(seed, bitcoin.networks.regtest);
  const node = root.derivePath(path);
  const { chainCode, publicKey } = node;
  const p2wpkh = bitcoin.payments.p2wpkh({ pubkey: publicKey, network: bitcoin.networks.regtest });
  const address =
    bitcoin.payments.p2sh({ redeem: p2wpkh, network: bitcoin.networks.regtest }).address ?? "";
  const uncompressed = eccWrapper.pointCompress(publicKey, false);

  return Promise.resolve({
    bitcoinAddress: address,
    publicKey: Buffer.from(uncompressed).toString("hex"),
    chainCode: (Buffer.isBuffer(chainCode)
      ? chainCode
      : Buffer.from(new Uint8Array(chainCode))
    ).toString("hex"),
  });
}

function createPaymentTransaction(seed: Buffer, arg: CreateTransaction): Promise<string> {
  const bip32 = BIP32Factory(eccWrapper);
  const root = bip32.fromSeed(seed, bitcoin.networks.regtest);

  const tx = new bitcoin.Psbt({ network: bitcoin.networks.regtest });

  if (typeof arg.lockTime === "number") tx.setLocktime(arg.lockTime);
  tx.setVersion(2);

  for (let i = 0; i < arg.inputs.length; i++) {
    const input = arg.inputs[i];
    if (!input[0].outputs) throw Error("Missing outputs array in transaction to sign");

    const inputTxBuffer = serializeTransaction(input[0], true);
    const inputTxid = bitcoin.crypto.hash256(inputTxBuffer);
    const spentOutputIndex = input[1];
    const spentTxOutput = input[0].outputs[spentOutputIndex];
    const amount = spentTxOutput.amount.readBigUInt64LE(0);
    const sequence = input[3];
    const inputNode = root.derivePath(arg.associatedKeysets[i]);
    const inputP2wpkh = bitcoin.payments.p2wpkh({
      pubkey: inputNode.publicKey,
      network: bitcoin.networks.regtest,
    });
    const inputRedeemScript = bitcoin.payments.p2sh({
      redeem: inputP2wpkh,
      network: bitcoin.networks.regtest,
    }).redeem!.output!;

    tx.addInput({
      hash: inputTxid, // `hash` it not valid with TypeScript, but mandatory
      index: spentOutputIndex,
      redeemScript: inputRedeemScript,
      witnessUtxo: { value: amount, script: spentTxOutput.script },
      sighashType: arg.sigHashType,
      ...(typeof sequence === "number" ? { sequence } : {}),
      ...(typeof arg.sigHashType === "number" ? { sighashType: arg.sigHashType } : {}),
    } as any);
  }

  const outputsConcat = Buffer.from(arg.outputScriptHex, "hex");
  const outputsBufferReader = new BufferReader(outputsConcat);
  const outputCount = outputsBufferReader.readVarInt();

  for (let i = 0; i < outputCount; i++) {
    const amount = outputsBufferReader.readUInt64();
    const outputScript = outputsBufferReader.readVarSlice();

    tx.addOutput({ value: BigInt(amount), script: outputScript });
  }

  for (let i = 0; i < tx.inputCount; i++) {
    const inputNode = root.derivePath(arg.associatedKeysets[i]);
    tx.signInput(i, inputNode);
  }

  tx.finalizeAllInputs();
  return Promise.resolve(tx.extractTransaction().toHex());
}

export async function buildSigner(): Promise<BitcoinSigner> {
  const mnemonic = generateMnemonic();
  const seed = await mnemonicToSeed(mnemonic);

  return {
    getWalletPublicKey: path => getPublicKey(seed, path),
    getWalletXpub: ({ path }) => getXpub(seed, path),
    splitTransaction: (arg1, arg2, arg3, arg4) => {
      return splitTransaction(arg1, arg2, arg3 ?? false, arg4 ?? []);
    },
    createPaymentTransaction: arg => createPaymentTransaction(seed, arg),
    signMessage: () => {
      throw new Error("Not implemented");
    },
  };
}

/**
 * Software signer for the **generic-adapter** strategy: plays the device on coin-bitcoin's
 * single-address Alpaca path. Accounts are native SegWit (P2WPKH, regtest).
 *
 * The generic `signOperation` calls `signTransaction(path, unsignedPsbt)` with the account's
 * address path; every input spends that one address, so each is signed with the key at `path`.
 * Like a Ledger app signing through hw-app-btc, it returns the whole signed transaction (hex), which
 * coin-bitcoin's `combine` checks against what was crafted.
 */
export type GenericBitcoinSigner = {
  getAddress: (path: string) => Promise<{ address: string; publicKey: string }>;
  getXpub: (path: string) => Promise<string>;
  signTransaction: (
    path: string,
    unsignedPsbtBase64: string,
    options?: { inputPaths?: string[] },
  ) => Promise<string>;
};

const stripMaster = (path: string): string => path.replace(/^m\//, "");

export async function buildGenericSigner(
  mnemonic: string = generateMnemonic(),
): Promise<GenericBitcoinSigner> {
  const seed = await mnemonicToSeed(mnemonic);
  const root = BIP32Factory(eccWrapper).fromSeed(seed, bitcoin.networks.regtest);
  const nodeAt = (path: string) => root.derivePath(stripMaster(path));

  return {
    getAddress: async (path: string) => {
      const { publicKey } = nodeAt(path);
      const address = bitcoin.payments.p2wpkh({
        pubkey: Buffer.from(publicKey),
        network: bitcoin.networks.regtest,
      }).address!;
      return { address, publicKey: Buffer.from(publicKey).toString("hex") };
    },
    getXpub: async (path: string) => nodeAt(path).neutered().toBase58(),
    signTransaction: async (
      path: string,
      unsignedPsbtBase64: string,
      options?: { inputPaths?: string[] },
    ) => {
      const psbt = bitcoin.Psbt.fromBase64(unsignedPsbtBase64, {
        network: bitcoin.networks.regtest,
      });
      for (let index = 0; index < psbt.inputCount; index++) {
        const node = nodeAt(options?.inputPaths?.[index] ?? path);
        psbt.signInput(index, {
          publicKey: Buffer.from(node.publicKey),
          sign: (hash: Buffer) => Buffer.from(node.sign(hash)),
        });
      }
      psbt.finalizeAllInputs();
      return psbt.extractTransaction().toHex();
    },
  };
}
