import type { AgentIntentRawTransaction } from "@domain/entity-agent-intent";
import { AgentIntentCraftMismatchError } from "./errors";
import type { AgentIntentTransactionSigner } from "./types";

const EVM_HEX_PREFIX = "0x";

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function base64ToBytes(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), char => char.codePointAt(0) ?? 0);
}

export function decodeRawTransaction(
  rawTransaction: AgentIntentRawTransaction,
  family: AgentIntentTransactionSigner["family"],
): Uint8Array {
  const isEvmEncoding = rawTransaction.startsWith(EVM_HEX_PREFIX);
  if (family === "evm" && isEvmEncoding) return hexToBytes(rawTransaction.slice(2));
  if (family === "solana" && !isEvmEncoding) return base64ToBytes(rawTransaction);
  throw new AgentIntentCraftMismatchError(`The crafted transaction is not a ${family} transaction`);
}
