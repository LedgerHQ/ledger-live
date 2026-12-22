import { Bip32PrivateKey } from "@stricahq/bip32ed25519";
import * as cbors from "@stricahq/cbors";
import type {
  CardanoSignRequest,
  CardanoSigner,
  SignerDRep,
  SignerTransaction,
  SignerTxCertificate,
  SignerTxOutput,
} from "@ledgerhq/coin-cardano/signer";
import { getProtocolParamsFixture } from "@ledgerhq/coin-cardano/fixtures/protocolParams";
import { toTyphonProtocolParams } from "@ledgerhq/coin-cardano/logic";
import {
  crypto as TyphonCrypto,
  address as TyphonAddress,
  types as TyphonTypes,
  utils as TyphonUtils,
  Transaction as TyphonTransaction,
} from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { mnemonicToEntropy } from "bip39";
import { Buffer } from "buffer";

const HARDENED = 0x80000000;
// Fixed mnemonic → deterministic addresses/keys across runs (all-zero entropy test vector).
const MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
// Cardano stake key lives at chain=2, index=0 of the account (CIP-1852).
const STAKE_CHAIN = 2;
const STAKE_INDEX = 0;
// The vote delegation flow requires Cardano app 8.0.10 or later.
const APP_VERSION = { major: 8, minor: 0, patch: 11 };

function parsePath(path: string): number[] {
  return path
    .replace(/^m\//, "")
    .split("/")
    .map(seg =>
      seg.endsWith("'") ? Number.parseInt(seg, 10) + HARDENED : Number.parseInt(seg, 10),
    );
}

type Keys = {
  derive: (segments: number[]) => Bip32PrivateKey;
  /** 28-byte blake2b hash of the public key at `path`: the address / certificate credential. */
  credentialHash: (path: string) => Buffer;
};

async function loadKeys(): Promise<Keys> {
  const rootKey = await Bip32PrivateKey.fromEntropy(
    Buffer.from(mnemonicToEntropy(MNEMONIC), "hex"),
  );
  const derive = (segments: number[]): Bip32PrivateKey =>
    segments.reduce<Bip32PrivateKey>((key, index) => key.derive(index), rootKey);
  const credentialHash = (path: string): Buffer =>
    derive(parsePath(path)).toBip32PublicKey().toPublicKey().hash();
  return { derive, credentialHash };
}

const stakePathOf = (path: string): string =>
  [...path.replace(/^m\//, "").split("/").slice(0, 3), STAKE_CHAIN, STAKE_INDEX].join("/");

export type CardanoTesterSigner = {
  /** @returns the Shelley base address (bech32) + the raw 32-byte ed25519 payment public key (hex). */
  getAddress: (path: string, networkId: number) => Promise<{ address: string; publicKey: string }>;
  /** Signs the unsigned tx's body hash, returning the 64-byte ed25519 signature (hex) for {@link combine}. */
  signTransaction: (path: string, unsignedTxHex: string) => Promise<string>;
};

export async function buildSigner(): Promise<CardanoTesterSigner> {
  const { derive, credentialHash } = await loadKeys();
  const rawPublicKey = (path: string): Buffer =>
    Buffer.from(derive(parsePath(path)).toBip32PublicKey().toPublicKey().toBytes());

  return {
    getAddress: async (path, networkId) => {
      const address = new TyphonAddress.BaseAddress(
        networkId,
        { hash: credentialHash(path), type: TyphonTypes.HashType.ADDRESS },
        { hash: credentialHash(stakePathOf(path)), type: TyphonTypes.HashType.ADDRESS },
      );
      return { address: address.getBech32(), publicKey: rawPublicKey(path).toString("hex") };
    },
    signTransaction: async (path, unsignedTxHex) => {
      const { value } = cbors.Decoder.decode(Buffer.from(unsignedTxHex, "hex"));
      const body = (value as unknown[])[0];
      const bodyHash = TyphonCrypto.hash32(cbors.Encoder.encode(body));
      return derive(parsePath(path)).toPrivateKey().sign(bodyHash).toString("hex");
    },
  };
}

/**
 * Software stand-in for the Cardano device app behind coin-cardano's legacy bridge. Like the device,
 * it rebuilds the transaction body from the structured sign request and signs that body's hash, so a
 * request that misdescribes the transaction yields witnesses the chain rejects.
 */
export async function buildLegacySigner(): Promise<CardanoSigner> {
  const { derive, credentialHash } = await loadKeys();

  const keyCredential = (path: string): TyphonTypes.HashCredential => ({
    hash: credentialHash(path),
    type: TyphonTypes.HashType.ADDRESS,
  });

  return {
    getAddress: async ({ path, stakingPathString, networkParams }) => ({
      addressHex: new TyphonAddress.BaseAddress(
        networkParams.networkId,
        keyCredential(path),
        keyCredential(stakingPathString),
      ).getHex(),
    }),

    getPublicKey: async accountPath => {
      // An extended public key is the 32-byte key followed by the 32-byte chain code.
      const xpub = derive(parsePath(accountPath)).toBip32PublicKey().toBytes();
      return {
        publicKeyHex: xpub.subarray(0, 32).toString("hex"),
        chainCodeHex: xpub.subarray(32).toString("hex"),
      };
    },

    getAppVersion: async () => APP_VERSION,

    sign: async ({ transaction, networkParams }: CardanoSignRequest) => {
      // Before the rebuild, which needs every input's key path.
      const paths = signingPaths(transaction);
      const bodyHash = rebuildBody(
        transaction,
        networkParams.networkId,
        keyCredential,
      ).getTransactionHash();
      const witnesses = paths.map(path => ({
        path: parsePath(path),
        witnessSignatureHex: derive(parsePath(path)).toPrivateKey().sign(bodyHash).toString("hex"),
      }));
      return { txHashHex: bodyHash.toString("hex"), witnesses };
    },
  };
}

/** Every key the transaction needs a witness from: spent inputs, certificates and withdrawals. */
function signingPaths(transaction: SignerTransaction): string[] {
  const paths = [
    ...transaction.inputs.map(input => {
      if (input.path === null) throw new Error("tester signer: input without a key path");
      return input.path;
    }),
    ...transaction.certificates.map(cert => cert.params.stakeCredential.keyPath),
    ...transaction.withdrawals.map(withdrawal => withdrawal.stakeCredential.keyPath),
  ];
  return [...new Set(paths)];
}

function rebuildBody(
  transaction: SignerTransaction,
  networkId: number,
  keyCredential: (path: string) => TyphonTypes.HashCredential,
): TyphonTransaction {
  if (transaction.auxiliaryData !== null) {
    throw new Error("tester signer: transactions with auxiliary data are not supported");
  }
  const baseAddress = (paymentPath: string, stakePath: string) =>
    new TyphonAddress.BaseAddress(networkId, keyCredential(paymentPath), keyCredential(stakePath));

  const tx = new TyphonTransaction({
    protocolParams: toTyphonProtocolParams(getProtocolParamsFixture()),
  });
  // The body carries only an input's reference; the address and amount drive Typhon's balancing,
  // which a rebuild does not run.
  transaction.inputs.forEach(input =>
    tx.addInput({
      txId: input.txHashHex,
      index: input.outputIndex,
      amount: new BigNumber(0),
      tokens: [],
      address: baseAddress(input.path as string, stakePathOf(input.path as string)),
    }),
  );
  transaction.outputs.forEach(output =>
    tx.addOutput({
      address: outputAddress(output, baseAddress),
      amount: new BigNumber(output.amount),
      tokens: output.tokenBundle.flatMap(({ policyIdHex, tokens }) =>
        tokens.map(token => ({
          policyId: policyIdHex,
          assetName: token.assetNameHex,
          amount: new BigNumber(token.amount),
        })),
      ),
    }),
  );
  transaction.certificates.forEach(cert => tx.addCertificate(toCertificate(cert, keyCredential)));
  transaction.withdrawals.forEach(withdrawal =>
    tx.addWithdrawal({
      rewardAccount: new TyphonAddress.RewardAddress(
        networkId,
        keyCredential(withdrawal.stakeCredential.keyPath),
      ),
      amount: new BigNumber(withdrawal.amount),
    }),
  );
  tx.setFee(new BigNumber(transaction.fee));
  if (transaction.ttl !== undefined) tx.setTTL(Number(transaction.ttl));
  return tx;
}

function outputAddress(
  output: SignerTxOutput,
  baseAddress: (paymentPath: string, stakePath: string) => TyphonAddress.BaseAddress,
): TyphonTypes.CardanoAddress {
  const { destination } = output;
  return destination.isDeviceOwnedAddress
    ? baseAddress(destination.params.spendingPath, destination.params.stakingPath)
    : TyphonUtils.getAddressFromHex(Buffer.from(destination.params.addressHex, "hex"));
}

function toDRep(dRep: SignerDRep): TyphonTypes.DRep {
  switch (dRep.type) {
    case "ABSTAIN":
      return { type: TyphonTypes.DRepType.ABSTAIN, key: undefined };
    case "NO_CONFIDENCE":
      return { type: TyphonTypes.DRepType.NO_CONFIDENCE, key: undefined };
    case "KEY_HASH":
      return { type: TyphonTypes.DRepType.ADDRESS, key: Buffer.from(dRep.keyHashHex, "hex") };
    case "SCRIPT_HASH":
      return { type: TyphonTypes.DRepType.SCRIPT, key: Buffer.from(dRep.scriptHashHex, "hex") };
  }
}

function toCertificate(
  cert: SignerTxCertificate,
  keyCredential: (path: string) => TyphonTypes.HashCredential,
): TyphonTypes.Certificate {
  const stakeCredential = keyCredential(cert.params.stakeCredential.keyPath);
  switch (cert.type) {
    case "REGISTRATION":
      return {
        type: TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION,
        cert: { stakeCredential, deposit: new BigNumber(cert.params.deposit) },
      };
    case "DEREGISTRATION":
      return {
        type: TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION,
        cert: { stakeCredential, deposit: new BigNumber(cert.params.deposit) },
      };
    case "DELEGATION":
      return {
        type: TyphonTypes.CertificateType.STAKE_DELEGATION,
        cert: { stakeCredential, poolHash: cert.params.poolKeyHashHex },
      };
    case "VOTE_DELEGATION":
      return {
        type: TyphonTypes.CertificateType.VOTE_DELEGATION,
        cert: { stakeCredential, dRep: toDRep(cert.params.dRep) },
      };
  }
}
