import { KeyAlgorithm, Transaction } from "casper-js-sdk";
import type { CasperMemo } from "../types";
import { casperAddressFromPubKey } from "./validateAddress";

const validHexRegExp = new RegExp(/[0-9A-Fa-f]{6}/g);
const validBase64RegExp = new RegExp(
  /^(?:[A-Za-z\d+/]{4})*(?:[A-Za-z\d+/]{3}=|[A-Za-z\d+/]{2}==)?$/,
);

export const isValidHex = (msg: string): boolean => validHexRegExp.test(msg);
export const isValidBase64 = (msg: string): boolean => validBase64RegExp.test(msg);

export const methodToString = (method: number): string => {
  if (method === 0) return "Token transfer";
  return "Unknown";
};

export const getBufferFromString = (message: string): Buffer => {
  if (isValidHex(message)) {
    return Buffer.from(message, "hex");
  }

  if (isValidBase64(message)) {
    return Buffer.from(message, "base64");
  }

  return Buffer.from(message);
};

export function toSafeNumber(value: bigint): number {
  if (value < Number.MIN_SAFE_INTEGER || value > Number.MAX_SAFE_INTEGER) {
    throw new RangeError(`value ${value} exceeds the safe integer range`);
  }

  return Number(value);
}

export function getTransferIdFromMemo(memo: CasperMemo | undefined): string | undefined {
  if (!memo) return undefined;
  if (memo.type === "string" && memo.kind === "transferId") return memo.value;
  return undefined;
}

/** A Casper address is the algorithm-tagged public key. */
export function addressFromDeviceResponse(r: { Address: string; publicKey: Buffer }): string {
  return r.Address.length
    ? r.Address.toLowerCase()
    : casperAddressFromPubKey(r.publicKey, KeyAlgorithm.SECP256K1);
}

/** The device omits the algorithm tag byte that `combine` and the node expect. */
export function tagSignature(signatureRS: Buffer): string {
  return Buffer.concat([Buffer.from([KeyAlgorithm.SECP256K1]), signatureRS]).toString("hex");
}

/** `craftTransaction` returns JSON, but the device signs the transaction bytes. */
export function getSigningPayload(txJson: string): Buffer {
  return Buffer.from(Transaction.fromJSON(txJson).toBytes());
}
