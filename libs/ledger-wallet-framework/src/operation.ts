import invariant from "invariant";
import BigNumber from "bignumber.js";
import { getEnv } from "@ledgerhq/live-env";
import { getCurrenciesResolver } from "./currencies/resolver";
import type {
  Account,
  AccountLike,
  AnyAccountId,
  NFTStandard,
  Operation,
  OperationId,
} from "@ledgerhq/types-live";
import { encodeERC1155OperationId, encodeERC721OperationId } from "./nft/nftOperationId";
import { decodeAccountId } from "./account/accountId";
import { encodeNftId } from "./nft/nftId";

const nftOperationIdEncoderPerStandard: Record<NFTStandard, (...args: any[]) => string> = {
  ERC721: encodeERC721OperationId,
  ERC1155: encodeERC1155OperationId,
  // Fallback for SPL on NFTStandard type using ERC721O encode
  // as we don't support sending currently
  SPL: encodeERC721OperationId,
};

export function findOperationInAccount(
  { operations, pendingOperations }: AccountLike,
  operationId: OperationId,
): Operation | null | undefined {
  for (let i = 0; i < operations.length; i++) {
    const op = operations[i];
    if (op.id === operationId) return op;

    if (op.internalOperations) {
      const internalOps = op.internalOperations;

      for (let j = 0; j < internalOps.length; j++) {
        const internalOp = internalOps[j];
        if (internalOp.id === operationId) return internalOp;
      }
    }

    if (op.nftOperations) {
      const nftOps = op.nftOperations;

      for (let j = 0; j < nftOps.length; j++) {
        const nftOp = nftOps[j];

        if (nftOp.id === operationId) return nftOp;
      }
    }
  }

  for (let i = 0; i < pendingOperations.length; i++) {
    const op = pendingOperations[i];
    if (op.id === operationId) return op;

    if (op.nftOperations) {
      const nftOps = op.nftOperations;

      for (let j = 0; j < nftOps.length; j++) {
        const nftOp = nftOps[j];

        if (nftOp.id === operationId) return nftOp;
      }
    }
  }

  return null;
}

export function encodeOperationId(
  accountId: AnyAccountId,
  hash: string,
  type: string,
): OperationId {
  return `${accountId}-${hash}-${type}`;
}

export function decodeOperationId(id: OperationId): {
  accountId: AnyAccountId;
  hash: string;
  type: string;
} {
  const [accountId, hash, type] = id.split("-");
  return {
    accountId,
    hash,
    type,
  };
}

export function encodeSubOperationId(
  accountId: AnyAccountId,
  hash: string,
  type: string,
  index: string | number,
): OperationId {
  return `${accountId}-${hash}-${type}-i${index}`;
}

export function decodeSubOperationId(id: OperationId): {
  accountId: AnyAccountId;
  hash: string;
  type: string;
  index: number;
} {
  const [accountId, hash, type, index] = id.split("-");
  return {
    accountId,
    hash,
    type,
    index: Number(index),
  };
}

export function patchOperationWithHash(operation: Operation, hash: string): Operation {
  return {
    ...operation,
    hash,
    id: encodeOperationId(operation.accountId, hash, operation.type),
    subOperations: operation.subOperations
      ? operation.subOperations.map(op => ({
          ...op,
          hash,
          id: encodeOperationId(op.accountId, hash, op.type),
        }))
      : [],
    nftOperations: operation.nftOperations
      ? operation.nftOperations.map((nftOp, i) => {
          const { currencyId } = decodeAccountId(operation.accountId);
          const nftId = encodeNftId(
            operation.accountId,
            nftOp.contract || "",
            nftOp.tokenId || "",
            currencyId,
          );
          const nftOperationIdEncoder =
            nftOperationIdEncoderPerStandard[(nftOp?.standard as NFTStandard) || ""] ||
            nftOperationIdEncoderPerStandard.ERC721;

          return {
            ...nftOp,
            hash,
            id: nftOperationIdEncoder(nftId, hash, nftOp.type, 0, i),
          };
        })
      : [],
  };
}

export function flattenOperationWithInternalsAndNfts(op: Operation): Operation[] {
  let ops: Operation[] = [];

  // ops of type NONE does not appear in lists
  if (op.type !== "NONE") {
    ops.push(op);
  }

  // all internal operations are expanded after the main op
  if (op.internalOperations) {
    ops = ops.concat(op.internalOperations);
  }

  // all nfts operations are expanded after the main op
  if (op.nftOperations) {
    ops = ops.concat(op.nftOperations);
  }

  return ops;
}

export const OPERATION_TYPE_IN_FAMILY = [
  "IN",
  "REWARD",
  "REWARD_PAYOUT",
  "WITHDRAW",
  "SHIELDED_TX_SAPLING_IN",
  "SHIELDED_TX_ORCHARD_IN",
  "SHIELDED_TX_IRONWOOD_IN",
];
export const OPERATION_TYPE_OUT_FAMILY = [
  "OUT",
  "REVEAL",
  "CREATE",
  "FEES",
  "DELEGATE",
  "REDELEGATE",
  "UNDELEGATE",
  "DELEGATE_VOTE",
  "OPT_IN",
  "OPT_OUT",
  "OPT_EDIT",
  "SLASH",
  "LOCK",
  "BURN",
  "ASSOCIATE_TOKEN",
  "CONTRACT_CALL",
  "UPDATE_ACCOUNT",
  "SHIELDED_TX_SAPLING_OUT",
  "SHIELDED_TX_ORCHARD_OUT",
  "SHIELDED_TX_IRONWOOD_OUT",
  "STAKE_NEURON",
  "TOP_UP_NEURON",
];
export const OPERATION_TYPE_STAKE_FAMILY = [
  "FREEZE",
  "UNFREEZE",
  "UNDELEGATE_RESOURCE",
  "WITHDRAW_EXPIRE_UNFREEZE",
  "LEGACY_UNFREEZE",
  "VOTE",
  "BOND",
  "UNBOND",
  "WITHDRAW_UNBONDED",
  "SET_CONTROLLER",
  "NOMINATE",
  "CHILL",
  "REVOKE",
  "APPROVE",
  "ACTIVATE",
  "UNLOCK",
  "STAKE",
  "UNSTAKE",
  "WITHDRAW_UNSTAKED",
];

export function getOperationAmountNumber(op: Operation): BigNumber {
  if (OPERATION_TYPE_IN_FAMILY.includes(op.type)) {
    return op.value;
  } else if (OPERATION_TYPE_OUT_FAMILY.includes(op.type)) {
    return op.value.negated();
  } else if (OPERATION_TYPE_STAKE_FAMILY.includes(op.type)) {
    return op.fee.negated();
  }
  return new BigNumber(0);
}

export function getOperationAmountNumberWithInternals(op: Operation): BigNumber {
  return flattenOperationWithInternalsAndNfts(op).reduce(
    (amount: BigNumber, op) => amount.plus(getOperationAmountNumber(op)),
    new BigNumber(0),
  );
}

export const getOperationConfirmationNumber = (operation: Operation, account: Account): number =>
  operation.blockHeight ? account.blockHeight - operation.blockHeight + 1 : 0;

export const getOperationConfirmationDisplayableNumber = (
  operation: Operation,
  account: Account,
): string =>
  account.blockHeight && operation.blockHeight && account.currency.blockAvgTime
    ? String(account.blockHeight - operation.blockHeight + 1)
    : "";

export const isConfirmedOperation = (
  operation: Operation,
  account: Account,
  confirmationsNb: number,
): boolean =>
  operation.blockHeight
    ? account.blockHeight - operation.blockHeight + 1 >= confirmationsNb
    : false;

type AddressPoisoningFilterOptions = {
  families?: string[] | null;
};

export const isAddressPoisoningOperation = (
  operation: Operation,
  account: AccountLike,
  options?: AddressPoisoningFilterOptions,
): boolean => {
  if (!operation.value.isZero() || account.type !== "TokenAccount") return false;

  const family = getCurrenciesResolver().getCryptoCurrencyById(
    account.token.parentCurrencyId,
  ).family;

  if (options?.families) {
    return options.families.includes(family);
  }

  // Fallback to environment variable if no families are provided to be retro-compatible
  const impactedFamilies = getEnv("ADDRESS_POISONING_FAMILIES")
    .split(",")
    .map((s: string) => s.trim());

  return impactedFamilies.includes(family);
};

/**
 * @param account The account of the transaction to edit
 * @param nonce The nouce of the transaction to edit
 * @returns true if the nonce corresponds to the oldest pending operation
 */
export const isOldestPendingOperation = (account: Account, nonce: BigNumber): boolean => {
  /**
   * The selected pending operation is the oldest if there is no pending
   * operation with a lower transactionSequenceNumber
   */
  return !account.pendingOperations.some(pendingOp => {
    /**
     * the pending operation must have a transactionSequenceNumber at this stage
     * since it should have previously been broadcasted
     */
    invariant(
      pendingOp.transactionSequenceNumber !== undefined,
      "transactionSequenceNumber required",
    );

    return pendingOp.transactionSequenceNumber.lt(nonce);
  });
};

const spentTxHashes = (operation: Operation): Set<string> | undefined => {
  const inputs = (operation.extra as { inputs?: unknown } | undefined)?.inputs;
  if (!Array.isArray(inputs)) return undefined;
  return new Set(
    inputs
      .filter((input): input is string => typeof input === "string" && input.includes("-"))
      .map(input => input.slice(0, input.lastIndexOf("-"))),
  );
};

/**
 * Whether a pending bitcoin operation can be edited (sped up) now.
 *
 * Bitcoin has no nonce: unconfirmed operations spending different UTXOs are replaced
 * independently. Only an unconfirmed parent — an operation of the account whose output this one
 * spends — must be edited first. Operations without `extra.inputs` fall back to "no older
 * unconfirmed operation".
 *
 * @param account The account of the transaction to edit
 * @param operation The transaction to edit
 */
export const isOldestBitcoinPendingOperation = (
  account: Account,
  operation: Operation,
): boolean => {
  const parentHashes = spentTxHashes(operation);
  if (parentHashes) {
    const unconfirmed = [
      ...account.pendingOperations,
      ...account.operations.filter(op => !op.blockHeight),
    ];
    return !unconfirmed.some(op => op.hash !== operation.hash && parentHashes.has(op.hash));
  }

  const date = operation.date;
  if (account.pendingOperations.length === 0) {
    return !account.operations.some(op => {
      if (!op.blockHeight) {
        return op.date.getTime() < date.getTime();
      }
      return false;
    });
  }
  return !account.pendingOperations.some(pendingOp => {
    /**
     * the pending operation must have a date at this stage
     * since it should have previously been broadcasted
     */
    invariant(pendingOp.date !== undefined, "date required");
    return pendingOp.date.getTime() < date.getTime();
  });
};
