import type { Account, TokenCurrencyId } from "@ledgerhq/types-live";
import { decode, fromWords } from "bech32";
import BigNumber from "bignumber.js";
import type { Transaction, MultiversXTransactionMode, MultiversXDelegation } from "./types";

/**
 * The human-readable-part of the bech32 addresses.
 */
const HRP = "erd";

/**
 * The length (in bytes) of a public key (from which a bech32 address can be obtained).
 */
const PUBKEY_LENGTH = 32;

function fromBech32(value: string): string {
  let decoded;

  try {
    decoded = decode(value);
  } catch {
    throw new Error("Erd address can't be created");
  }

  const prefix = decoded.prefix;
  if (prefix !== HRP) {
    throw new Error("Bad HRP");
  }

  const pubkey = Buffer.from(fromWords(decoded.words));
  if (pubkey.length !== PUBKEY_LENGTH) {
    throw new Error("Erd address can't be created");
  }

  return value;
}

/**
 * Returns true if address is a valid bech32
 *
 * @param {string} address
 */
export const isValidAddress = (address: string): boolean => {
  try {
    fromBech32(address);
    return true;
  } catch {
    return false;
  }
};

export const isSelfTransaction = (a: Account, t: Transaction): boolean => {
  return t.recipient === a.freshAddress;
};

export function toMultiversXMode(mode: unknown): MultiversXTransactionMode | undefined {
  switch (mode) {
    case undefined:
    case "send":
      return "send";
    case "delegate":
      return "delegate";
    case "undelegate":
    case "unDelegate":
      return "unDelegate";
    case "claimReward":
    case "claimRewards":
      return "claimRewards";
    case "compoundReward":
    case "reDelegateRewards":
      return "reDelegateRewards";
    case "withdraw":
      return "withdraw";
    default:
      return undefined;
  }
}

// For some transaction modes the amount doesn't belong to the account's balance
export const isAmountSpentFromBalance = (mode: MultiversXTransactionMode) => {
  return ["send", "delegate"].includes(mode);
};

export const computeDelegationBalance = (delegations: MultiversXDelegation[]): BigNumber => {
  let totalDelegationBalance = new BigNumber(0);

  for (const delegation of delegations) {
    let delegationBalance = new BigNumber(delegation.userActiveStake).plus(
      new BigNumber(delegation.claimableRewards),
    );

    for (const undelegation of delegation.userUndelegatedList) {
      delegationBalance = delegationBalance.plus(new BigNumber(undelegation.amount));
    }

    totalDelegationBalance = totalDelegationBalance.plus(delegationBalance);
  }

  return totalDelegationBalance;
};

export const extractTokenId = (tokenId: TokenCurrencyId) => {
  return tokenId.split("/")[2];
};
