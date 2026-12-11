import { InvalidTransactionError } from "@ledgerhq/coin-module-framework/errors";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { BlockhashWithExpiryBlockHeight, TransactionError } from "@solana/web3.js";
import { SYSTEM_PROGRAM_ADDRESS } from "@solana-program/system";
import {
  decodeTransaction,
  getFirstInstruction,
  getRecentBlockhash,
} from "../network/chain/transaction";
import type { Transaction } from "@solana/kit";
import type { ChainAPI } from "../network";
import { SolanaTxBlockhashExpired } from "../errors";

type BroadcastOptions = {
  recentBlockhash?: BlockhashWithExpiryBlockHeight;
};

// SPL Token program error codes — https://github.com/solana-program/token/blob/main/program/src/error.rs
const SPL_TOKEN_INSUFFICIENT_FUNDS = 1;
const SPL_TOKEN_ACCOUNT_FROZEN = 17;

function getTransactionErrorKey(err: TransactionError | null): string | undefined {
  if (typeof err === "string") return err;
  if (err && typeof err === "object") return Object.keys(err)[0];
  return undefined;
}

function classifySimulationError(err: TransactionError): Error {
  switch (getTransactionErrorKey(err)) {
    case "InsufficientFundsForRent":
      return new InvalidTransactionError("Insufficient funds for rent");
    case "InsufficientFundsForFee":
      return new InvalidTransactionError("Insufficient funds for fee");
    case "AccountInUse":
      return new InvalidTransactionError("Account in use");
    case "AlreadyProcessed":
      return new InvalidTransactionError("Already processed");
    case "BlockhashNotFound":
      return new InvalidTransactionError("Blockhash not found");
    case "InstructionError": {
      const [instructionIndex, detail] =
        (err as { InstructionError: [number, unknown] }).InstructionError ?? [];
      const fields = { err, instructionIndex };
      if (detail === "InsufficientFunds")
        return new InvalidTransactionError("Insufficient funds", fields);
      if (detail && typeof detail === "object" && "Custom" in detail) {
        const custom = (detail as { Custom: number }).Custom;
        if (custom === SPL_TOKEN_ACCOUNT_FROZEN)
          return new InvalidTransactionError("Token account frozen", fields);
        if (custom === SPL_TOKEN_INSUFFICIENT_FUNDS)
          return new InvalidTransactionError("Insufficient funds", fields);
      }
      return new InvalidTransactionError("Transaction simulation failed", fields);
    }
    default:
      return new InvalidTransactionError("Transaction simulation failed", { err });
  }
}

// Time for a node to confirm a blockhash it has only processed.
const BLOCKHASH_RETRY_DELAY_MS = 500;

function simulate(api: ChainAPI, signedTx: Uint8Array) {
  return api.simulateTransaction(signedTx, {
    sigVerify: true,
    replaceRecentBlockhash: false,
    commitment: "confirmed",
  });
}

// The node treats a transaction as durable-nonce when its first instruction is the System program's
// AdvanceNonceAccount (4 as a little-endian u32). Its `recentBlockhash` then holds the nonce value,
// which `isBlockhashValid` always reports as invalid: only the simulation can check it.
const ADVANCE_NONCE_ACCOUNT = 4;

function usesDurableNonce(transaction: Transaction): boolean {
  const first = getFirstInstruction(transaction);
  if (!first) return false;
  const { data } = first;
  return (
    first.programAddress === SYSTEM_PROGRAM_ADDRESS &&
    data !== undefined &&
    data.length >= 4 &&
    Buffer.from(data).readUInt32LE(0) === ADVANCE_NONCE_ACCOUNT
  );
}

// Checked at `processed`, the node's latest view, so a blockhash not yet confirmed is not called expired.
async function isBlockhashExpired(
  logger: Logger,
  api: ChainAPI,
  blockhash: string,
): Promise<boolean> {
  try {
    return !(await api.isBlockhashValid(blockhash, "processed"));
  } catch (error) {
    logger("solana", "blockhash validity check failed", { error });
    return false;
  }
}

/**
 *
 * @param logger - The logger injected by the caller
 * @param api - The Solana API client
 * @param tx - The transaction to broadcast in base64 format
 * @param options - The broadcast options
 * @returns The transaction hash
 */
export async function broadcast(
  logger: Logger,
  api: ChainAPI,
  tx: string,
  options?: BroadcastOptions,
): Promise<string> {
  const buffer = Buffer.from(tx, "base64");
  const signedTx = decodeTransaction(buffer);
  const recentBlockhash = getRecentBlockhash(signedTx);

  // An expired blockhash cannot pass the simulation, so it is not run.
  if (!usesDurableNonce(signedTx) && (await isBlockhashExpired(logger, api, recentBlockhash))) {
    throw new SolanaTxBlockhashExpired();
  }

  let { value } = await simulate(api, buffer);

  if (getTransactionErrorKey(value.err) === "BlockhashNotFound") {
    // Valid at `processed`, or not checked: this node may not have confirmed the blockhash yet.
    logger("solana", "blockhash not found, simulating again", { logs: value.logs });
    await new Promise(resolve => setTimeout(resolve, BLOCKHASH_RETRY_DELAY_MS));
    ({ value } = await simulate(api, buffer));
  }

  if (value.err !== null) {
    logger("solana", "transaction simulation failed", { err: value.err, logs: value.logs });
    throw classifySimulationError(value.err);
  }

  return api.sendRawTransaction(buffer, options?.recentBlockhash);
}
