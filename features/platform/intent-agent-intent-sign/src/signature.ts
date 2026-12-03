import { AgentIntentSignatureSchema, type AgentIntentSignature } from "@domain/entity-agent-intent";
import { AgentIntentSignatureFormatError } from "./errors";
import type { EvmTransactionSignature } from "./types";

const SCALAR_HEX_LENGTH = 64;
const SOLANA_SIGNATURE_BYTES = 64;
const RLP_LIST_PREFIX = 0xc0;
const EIP155_V_OFFSET = 35;
const V_27 = 27;
const V_28 = 28;

function toScalarHex(value: string): string {
  const hex = (value.startsWith("0x") ? value.slice(2) : value).toLowerCase();
  if (!/^[0-9a-f]*$/.test(hex) || hex.length === 0 || hex.length > SCALAR_HEX_LENGTH) {
    throw new AgentIntentSignatureFormatError(`Invalid signature scalar "${value}"`);
  }
  return hex.padStart(SCALAR_HEX_LENGTH, "0");
}

function isTypedTransaction(transaction: Uint8Array): boolean {
  const firstByte = transaction[0];
  if (firstByte === undefined) {
    throw new AgentIntentSignatureFormatError("Empty EVM transaction");
  }
  return firstByte < RLP_LIST_PREFIX;
}

function normalizeV(v: number, transaction: Uint8Array): number {
  if (v === V_27 || v === V_28) return v;
  if (isTypedTransaction(transaction)) {
    if (v === 0 || v === 1) return V_27 + v;
  } else if (v >= EIP155_V_OFFSET) {
    return V_27 + ((v - EIP155_V_OFFSET) % 2);
  }
  throw new AgentIntentSignatureFormatError(`Unexpected signature v ${v}`);
}

function parseSignature(signature: string): AgentIntentSignature {
  const parsed = AgentIntentSignatureSchema.safeParse(signature);
  if (!parsed.success) {
    throw new AgentIntentSignatureFormatError(parsed.error.issues[0]?.message);
  }
  return parsed.data;
}

export function toEvmIntentSignature(
  { r, s, v }: EvmTransactionSignature,
  transaction: Uint8Array,
): AgentIntentSignature {
  const vHex = normalizeV(v, transaction).toString(16);
  return parseSignature(`0x${toScalarHex(r)}${toScalarHex(s)}${vHex}`);
}

export function toSolanaIntentSignature(signature: Uint8Array): AgentIntentSignature {
  if (signature.length !== SOLANA_SIGNATURE_BYTES) {
    throw new AgentIntentSignatureFormatError(
      `Expected a ${SOLANA_SIGNATURE_BYTES}-byte Solana signature, got ${signature.length}`,
    );
  }
  const hex = Array.from(signature, byte => byte.toString(16).padStart(2, "0")).join("");
  return parseSignature(hex);
}
