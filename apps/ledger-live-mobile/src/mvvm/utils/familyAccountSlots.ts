import type { Account, AccountLike } from "@ledgerhq/types-live";
import perFamilyGetAssetTagI18nKey from "~/generated/getAssetTagI18nKey";
import perFamilyIsTransferDisabled from "~/generated/isTransferDisabled";
import perFamilyWithoutReplacedOperations from "~/generated/withoutReplacedOperations";
import perFamilyReconcileOperations from "~/generated/reconcileOperations";
import perFamilyPrivateOperationMetadata from "~/generated/privateOperationMetadata";

/** An account the family blocks from sending, such as a frozen XRPL token */
export type IsTransferDisabled = (
  account: AccountLike,
  parentAccount: Account | null | undefined,
) => boolean;

/** i18n key of a tag shown next to the asset name in asset lists, such as "Frozen" */
export type GetAssetTagI18nKey = (
  account: AccountLike,
  parentAccount: Account | null | undefined,
) => string | undefined;

/**
 * The operations without the transactions a confirmed one replaced and the unconfirmed ones that
 * expired, as a sync of the family leaves them
 */
export type WithoutReplacedOperations = <
  T extends {
    hash: string;
    date: string | number | Date;
    blockHeight?: number | null | undefined;
    extra?: unknown;
  },
>(
  operations: T[],
) => T[];

/** The parts of an operation that can hold private data */
export type OperationWithMetadata = {
  type: string;
  recipients?: string[];
  extra?: unknown;
};

/**
 * How a copy of an operation rebuilt from public data, while the account's private info could not
 * be read, gets back what only the private copy holds
 */
export type PrivateOperationMetadata = {
  /** The record's copy of an operation, with what its stored copy holds and it lacks */
  fromStored: <T extends OperationWithMetadata>(saved: T, stored: T) => T;
  /** The operation that confirms a pending one, with what the pending one holds */
  fromPending: <T extends OperationWithMetadata>(confirmed: T, pending: T) => T;
};

/** Reconciles same-hash, same-direction cross-pool operations when merging outside a sync */
export type ReconcileOperations = <
  T extends {
    hash: string;
    type: string;
    recipients?: string[];
    extra?: unknown;
  },
>(
  operations: T[],
) => T[];

function getAccountFamily(
  account: AccountLike,
  parentAccount: Account | null | undefined,
): string | undefined {
  return account.type === "Account" ? account.currency.family : parentAccount?.currency.family;
}

function hasIsTransferDisabled(family: string): family is keyof typeof perFamilyIsTransferDisabled {
  return Object.hasOwn(perFamilyIsTransferDisabled, family);
}

function hasGetAssetTagI18nKey(family: string): family is keyof typeof perFamilyGetAssetTagI18nKey {
  return Object.hasOwn(perFamilyGetAssetTagI18nKey, family);
}

export const isTransferDisabled: IsTransferDisabled = (account, parentAccount) => {
  const family = getAccountFamily(account, parentAccount);
  if (!family || !hasIsTransferDisabled(family)) return false;
  return perFamilyIsTransferDisabled[family](account, parentAccount);
};

export const getAssetTagI18nKey: GetAssetTagI18nKey = (account, parentAccount) => {
  const family = getAccountFamily(account, parentAccount);
  if (!family || !hasGetAssetTagI18nKey(family)) return undefined;
  return perFamilyGetAssetTagI18nKey[family](account, parentAccount);
};

function hasWithoutReplacedOperations(
  family: string,
): family is keyof typeof perFamilyWithoutReplacedOperations {
  return Object.hasOwn(perFamilyWithoutReplacedOperations, family);
}

export const withoutReplacedOperations = <
  T extends Parameters<WithoutReplacedOperations>[0][number],
>(
  family: string | undefined,
  operations: T[],
): T[] => {
  if (!family || !hasWithoutReplacedOperations(family)) return operations;
  return perFamilyWithoutReplacedOperations[family](operations);
};

function hasReconcileOperations(
  family: string,
): family is keyof typeof perFamilyReconcileOperations {
  return Object.hasOwn(perFamilyReconcileOperations, family);
}

export const reconcileOperations = <T extends Parameters<ReconcileOperations>[0][number]>(
  family: string | undefined,
  operations: T[],
): T[] => {
  if (!family || !hasReconcileOperations(family)) return operations;
  return perFamilyReconcileOperations[family](operations);
};

function hasPrivateOperationMetadata(
  family: string,
): family is keyof typeof perFamilyPrivateOperationMetadata {
  return Object.hasOwn(perFamilyPrivateOperationMetadata, family);
}

const keepPublicCopy: PrivateOperationMetadata = {
  fromStored: saved => saved,
  fromPending: confirmed => confirmed,
};

export const privateOperationMetadata = (family: string | undefined): PrivateOperationMetadata => {
  if (!family || !hasPrivateOperationMetadata(family)) return keepPublicCopy;
  return perFamilyPrivateOperationMetadata[family];
};
