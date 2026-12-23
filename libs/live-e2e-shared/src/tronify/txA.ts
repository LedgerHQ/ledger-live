import { createHash } from "node:crypto";
import { Signature, SigningKey, computeAddress, decodeBase58, encodeBase58 } from "ethers";

/** USDT (TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t), the token a Tronify rent is paid in. */
export const USDT_CONTRACT_HEX = "41a614f803b6fd780986a42c78ec9c7f77e6ded13c";

const TRIGGER_SMART_CONTRACT = 31;
const TRIGGER_SMART_CONTRACT_TYPE_URL = "type.googleapis.com/protocol.TriggerSmartContract";
const TRC20_TRANSFER_SELECTOR = "a9059cbb";

export type RentPaymentFields = {
  ownerHex: string;
  payeeHex: string;
  amountBaseUnits: bigint;
  refBlockBytes: string;
  refBlockHash: string;
  expiration: number;
  timestamp: number;
  feeLimit: number;
  memo?: string;
  permissionId?: number;
};

const sha256 = (bytes: Uint8Array): Buffer => createHash("sha256").update(bytes).digest();

const fromHex = (hex: string): Buffer => Buffer.from(hex, "hex");

const HEX_BYTES = /^([0-9a-f]{2})+$/i;

function varint(value: number | bigint): Buffer {
  const bytes: number[] = [];
  let rest = BigInt(value);
  while (rest > 0x7fn) {
    bytes.push(Number(rest & 0x7fn) | 0x80);
    rest >>= 7n;
  }
  bytes.push(Number(rest));
  return Buffer.from(bytes);
}

const varintField = (field: number, value: number | bigint): Buffer =>
  Buffer.concat([varint(field << 3), varint(value)]);

const bytesField = (field: number, value: Uint8Array): Buffer =>
  Buffer.concat([varint((field << 3) | 2), varint(value.length), value]);

const abiWord = (hex: string): string => hex.padStart(64, "0");

/** `transfer(address,uint256)` call data. The address word is the 20-byte address left-padded, as
 * in Tronify's own payments. */
export function trc20TransferCallHex(payeeHex: string, amountBaseUnits: bigint): string {
  return (
    TRC20_TRANSFER_SELECTOR + abiWord(payeeHex.slice(-40)) + abiWord(amountBaseUnits.toString(16))
  );
}

type UsdtTransferMatchOptions = { rawDataHex: string; toHex: string; amountBaseUnits: bigint };

/** Whether raw_data hex holds a USDT `transfer(to, amount)`, whichever way its address word is
 * padded. */
export function isUsdtTransfer(options: UsdtTransferMatchOptions): boolean {
  const { rawDataHex, toHex, amountBaseUnits } = options;
  const hex = rawDataHex.toLowerCase();
  const call = hex.indexOf(TRC20_TRANSFER_SELECTOR);
  if (!hex.includes(USDT_CONTRACT_HEX) || call < 0) return false;
  const args = hex.slice(call + TRC20_TRANSFER_SELECTOR.length);
  if (args.length < 128) return false;
  return (
    args.slice(24, 64) === toHex.slice(-40).toLowerCase() &&
    BigInt(`0x${args.slice(64, 128)}`) === amountBaseUnits
  );
}

/** raw_data hex of a USDT `transfer(payee, amount)` from `ownerHex`, the shape of Tronify's rent
 * payments. Fields go out in field-number order and unset ones are left out, as protobuf encodes
 * them, so coin-tron's canonical-encoding check accepts the bytes. */
export function encodeRentPaymentRawData(p: RentPaymentFields): string {
  const trigger = Buffer.concat([
    bytesField(1, fromHex(p.ownerHex)),
    bytesField(2, fromHex(USDT_CONTRACT_HEX)),
    bytesField(4, fromHex(trc20TransferCallHex(p.payeeHex, p.amountBaseUnits))),
  ]);
  const parameter = Buffer.concat([
    bytesField(1, Buffer.from(TRIGGER_SMART_CONTRACT_TYPE_URL)),
    bytesField(2, trigger),
  ]);
  const contract = Buffer.concat([
    varintField(1, TRIGGER_SMART_CONTRACT),
    bytesField(2, parameter),
    ...(p.permissionId ? [varintField(5, p.permissionId)] : []),
  ]);
  return Buffer.concat([
    bytesField(1, fromHex(p.refBlockBytes)),
    bytesField(4, fromHex(p.refBlockHash)),
    varintField(8, p.expiration),
    ...(p.memo ? [bytesField(10, Buffer.from(p.memo, "utf8"))] : []),
    bytesField(11, contract),
    varintField(14, p.timestamp),
    varintField(18, p.feeLimit),
  ]).toString("hex");
}

const TRANSFER_CONTRACT = 1;
const TRANSFER_CONTRACT_TYPE_URL = "type.googleapis.com/protocol.TransferContract";

export type TrxRentPaymentFields = Omit<RentPaymentFields, "feeLimit" | "permissionId">;

/** raw_data hex of a TRX transfer of `amountBaseUnits` sun from `ownerHex` to `payeeHex`, the shape of
 * Tronify's TRX rent payments: no fee_limit, canonical field order. */
export function encodeTrxRentPaymentRawData(p: TrxRentPaymentFields): string {
  const transfer = Buffer.concat([
    bytesField(1, fromHex(p.ownerHex)),
    bytesField(2, fromHex(p.payeeHex)),
    varintField(3, p.amountBaseUnits),
  ]);
  const parameter = Buffer.concat([
    bytesField(1, Buffer.from(TRANSFER_CONTRACT_TYPE_URL)),
    bytesField(2, transfer),
  ]);
  const contract = Buffer.concat([varintField(1, TRANSFER_CONTRACT), bytesField(2, parameter)]);
  return Buffer.concat([
    bytesField(1, fromHex(p.refBlockBytes)),
    bytesField(4, fromHex(p.refBlockHash)),
    varintField(8, p.expiration),
    ...(p.memo ? [bytesField(10, Buffer.from(p.memo, "utf8"))] : []),
    bytesField(11, contract),
    varintField(14, p.timestamp),
  ]).toString("hex");
}

type ProtoField = { field: number; value: bigint | Buffer };

function readVarint(bytes: Buffer, start: number): { value: bigint; next: number } {
  let value = 0n;
  for (let offset = start, shift = 0n; offset < bytes.length; offset++, shift += 7n) {
    const byte = bytes[offset];
    value |= BigInt(byte & 0x7f) << shift;
    if (byte < 0x80) return { value, next: offset + 1 };
  }
  throw new Error("Truncated protobuf varint");
}

function readFields(bytes: Buffer): ProtoField[] {
  const fields: ProtoField[] = [];
  for (let offset = 0; offset < bytes.length;) {
    const key = readVarint(bytes, offset);
    const field = Number(key.value >> 3n);
    const wireType = Number(key.value & 7n);
    const content = readVarint(bytes, key.next);
    if (wireType === 0) {
      fields.push({ field, value: content.value });
      offset = content.next;
    } else if (wireType === 2) {
      const end = content.next + Number(content.value);
      if (end > bytes.length) throw new Error("Truncated protobuf field");
      fields.push({ field, value: bytes.subarray(content.next, end) });
      offset = end;
    } else {
      throw new Error(`Unsupported protobuf wire type ${wireType}`);
    }
  }
  return fields;
}

const onlyField = (fields: ProtoField[], field: number): bigint | Buffer | undefined => {
  const matches = fields.filter(entry => entry.field === field);
  return matches.length === 1 ? matches[0].value : undefined;
};

export type TrxTransfer = { payerHex: string; payeeHex: string; amountBaseUnits: bigint };

/** The TRX transfer raw_data hex holds, or undefined when it holds anything else. */
export function decodeTrxTransfer(rawDataHex: string): TrxTransfer | undefined {
  // Buffer.from drops a trailing nibble or non-hex tail, which would decode a different upload.
  if (!HEX_BYTES.test(rawDataHex)) return undefined;
  try {
    const contracts = readFields(fromHex(rawDataHex)).filter(({ field }) => field === 11);
    if (contracts.length !== 1 || !Buffer.isBuffer(contracts[0].value)) return undefined;
    const contract = readFields(contracts[0].value);
    const parameter = onlyField(contract, 2);
    if (onlyField(contract, 1) !== BigInt(TRANSFER_CONTRACT) || !Buffer.isBuffer(parameter)) {
      return undefined;
    }
    const value = onlyField(readFields(parameter), 2);
    if (!Buffer.isBuffer(value)) return undefined;
    const transfer = readFields(value);
    const [owner, to, amount] = [1, 2, 3].map(field => onlyField(transfer, field));
    if (!Buffer.isBuffer(owner) || !Buffer.isBuffer(to) || typeof amount !== "bigint") {
      return undefined;
    }
    return {
      payerHex: owner.toString("hex"),
      payeeHex: to.toString("hex"),
      amountBaseUnits: amount,
    };
  } catch {
    return undefined;
  }
}

const SIGNATURE_HEX_LENGTH = 130;
const ETHEREUM_RECOVERY_OFFSET = 27;
const SECP256K1_ORDER = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;

/** The 41-prefixed hex address whose key made `signatureHex` (r, s, v; v as 0/1 or 27/28) over the
 * transaction, or undefined when it recovers no key. */
export function recoverSignerHex(rawDataHex: string, signatureHex: string): string | undefined {
  if (!/^[0-9a-f]+$/i.test(signatureHex) || signatureHex.length !== SIGNATURE_HEX_LENGTH) {
    return undefined;
  }
  const v = Number.parseInt(signatureHex.slice(128), 16);
  const yParity = v >= ETHEREUM_RECOVERY_OFFSET ? v - ETHEREUM_RECOVERY_OFFSET : v;
  if (yParity !== 0 && yParity !== 1) return undefined;
  // java-tron accepts a high s; ethers only takes its low-s twin, which recovers the same key.
  const s = BigInt(`0x${signatureHex.slice(64, 128)}`);
  const isHighS = s > SECP256K1_ORDER / 2n;
  try {
    const signature = Signature.from({
      r: `0x${signatureHex.slice(0, 64)}`,
      s: `0x${(isHighS ? SECP256K1_ORDER - s : s).toString(16).padStart(64, "0")}`,
      yParity: isHighS === (yParity === 1) ? 0 : 1,
    });
    const publicKey = SigningKey.recoverPublicKey(`0x${tronTxId(rawDataHex)}`, signature);
    return `41${computeAddress(publicKey).slice(2).toLowerCase()}`;
  } catch {
    return undefined;
  }
}

/** A TRON txID: sha256 of the raw_data bytes. */
export function tronTxId(rawDataHex: string): string {
  return sha256(fromHex(rawDataHex)).toString("hex");
}

const checksum = (payload: Uint8Array): Buffer => sha256(sha256(payload)).subarray(0, 4);

/** TRON base58check address → 41-prefixed hex. */
export function base58ToHex(address: string): string {
  const decoded = fromHex(decodeBase58(address).toString(16).padStart(50, "0"));
  const payload = decoded.subarray(0, 21);
  if (decoded.length !== 25 || !checksum(payload).equals(decoded.subarray(21))) {
    throw new Error(`Invalid TRON address checksum: ${address}`);
  }
  return payload.toString("hex");
}

/** 41-prefixed hex → TRON base58check address. */
export function hexToBase58(hex: string): string {
  const payload = fromHex(hex);
  return encodeBase58(Buffer.concat([payload, checksum(payload)]));
}

/** raw_data hex (field 1) of a signed `Transaction`, the form `wallet/broadcasthex` receives. */
export function signedTransactionRawDataHex(signedHex: string): string {
  const bytes = fromHex(signedHex);
  if (bytes[0] !== 0x0a) throw new Error("Signed transaction does not start with raw_data");
  let length = 0;
  let offset = 1;
  for (let shift = 0; ; shift += 7) {
    const byte = bytes[offset++];
    if (byte === undefined) throw new Error("Signed transaction is truncated");
    length += (byte & 0x7f) * 2 ** shift;
    if (byte < 0x80) break;
  }
  return bytes.subarray(offset, offset + length).toString("hex");
}

// Mirrors coin-tron's signedTxBandwidth: https://github.com/tronprotocol/java-tron/blob/71654e1700b56712815d922e781538d18a648953/chainbase/src/main/java/org/tron/core/db/BandwidthProcessor.java#L114-L128
const SIGNATURE_FIELD_BYTES = 1 + 1 + 65;
const MAX_RESULT_SIZE_IN_TX = 64;

/** The bandwidth a single-signature transaction with these raw bytes consumes on chain. */
export function signedTxBandwidth(rawDataHex: string): number {
  const length = rawDataHex.length / 2;
  return 1 + varint(length).length + length + SIGNATURE_FIELD_BYTES + MAX_RESULT_SIZE_IN_TX;
}
