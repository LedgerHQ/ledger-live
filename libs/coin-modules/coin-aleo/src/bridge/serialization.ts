import BigNumber from "bignumber.js";
import type {
  AccountRaw,
  Account,
  OperationExtra,
  OperationExtraRaw,
  TokenAccount,
  TokenAccountRaw,
} from "@ledgerhq/types-live";
import type {
  AleoAccount,
  AleoAccountRaw,
  AleoOperationExtra,
  AleoOperationExtraRaw,
  AleoResources,
  AleoResourcesRaw,
  AleoTokenAccount,
  AleoTokenAccountRaw,
} from "../types";
import { isAleoOperationExtra, isAleoOperationExtraRaw } from "../logic/utils";

export function toAleoResourcesRaw(resources: AleoResources): AleoResourcesRaw {
  return {
    transparentBalance: resources.transparentBalance.toString(),
    privateBalance: resources.privateBalance?.toString() ?? null,
    provableApi: resources.provableApi ? JSON.stringify(resources.provableApi) : null,
    lastPrivateSyncDate: resources.lastPrivateSyncDate
      ? resources.lastPrivateSyncDate.toISOString()
      : null,
    unspentPrivateRecords: resources.unspentPrivateRecords
      ? JSON.stringify(resources.unspentPrivateRecords)
      : null,
    ...(BigNumber.isBigNumber(resources.bondedBalance) && {
      bondedBalance: resources.bondedBalance.toString(),
      bondedValidator: resources.bondedValidator ?? null,
      unbondingBalance: resources.unbondingBalance?.toString() ?? "0",
      unbondingHeight: resources.unbondingHeight ?? null,
    }),
    ...(typeof resources.hasMigratedPublicTokens === "boolean" && {
      hasMigratedPublicTokens: resources.hasMigratedPublicTokens,
    }),
    ...(typeof resources.hasMigratedPrivateTokens === "boolean" && {
      hasMigratedPrivateTokens: resources.hasMigratedPrivateTokens,
    }),
    ...(typeof resources.hasMigratedStaking === "boolean" && {
      hasMigratedStaking: resources.hasMigratedStaking,
    }),
  };
}

export function fromAleoResourcesRaw(rawResources: AleoResourcesRaw): AleoResources {
  return {
    transparentBalance: new BigNumber(rawResources.transparentBalance),
    privateBalance: rawResources.privateBalance ? new BigNumber(rawResources.privateBalance) : null,
    provableApi: rawResources.provableApi ? JSON.parse(rawResources.provableApi) : null,
    lastPrivateSyncDate: rawResources.lastPrivateSyncDate
      ? new Date(rawResources.lastPrivateSyncDate)
      : null,
    unspentPrivateRecords: rawResources.unspentPrivateRecords
      ? JSON.parse(rawResources.unspentPrivateRecords)
      : null,
    ...(typeof rawResources.bondedBalance === "string" && {
      bondedBalance: new BigNumber(rawResources.bondedBalance),
      bondedValidator: rawResources.bondedValidator ?? null,
      unbondingBalance: new BigNumber(rawResources.unbondingBalance ?? 0),
      unbondingHeight: rawResources.unbondingHeight ?? null,
    }),
    ...(typeof rawResources.hasMigratedPublicTokens === "boolean" && {
      hasMigratedPublicTokens: rawResources.hasMigratedPublicTokens,
    }),
    ...(typeof rawResources.hasMigratedPrivateTokens === "boolean" && {
      hasMigratedPrivateTokens: rawResources.hasMigratedPrivateTokens,
    }),
    ...(typeof rawResources.hasMigratedStaking === "boolean" && {
      hasMigratedStaking: rawResources.hasMigratedStaking,
    }),
  };
}

export function assignToAccountRaw(account: Account, accountRaw: AccountRaw): void {
  const aleoAccount = account as AleoAccount;
  const aleoAccountRaw = accountRaw as AleoAccountRaw;

  if (aleoAccount.aleoResources) {
    aleoAccountRaw.aleoResources = toAleoResourcesRaw(aleoAccount.aleoResources);
  }
}

export function assignFromAccountRaw(accountRaw: AccountRaw, account: Account) {
  const aleoAccount = account as AleoAccount;
  const aleoAccountRaw = accountRaw as AleoAccountRaw;

  if (aleoAccountRaw.aleoResources) {
    aleoAccount.aleoResources = fromAleoResourcesRaw(aleoAccountRaw.aleoResources);
  }
}

export function assignToTokenAccountRaw(
  tokenAccount: TokenAccount,
  tokenAccountRaw: TokenAccountRaw,
): void {
  const aleoTokenAccount = tokenAccount as AleoTokenAccount;
  const aleoTokenAccountRaw = tokenAccountRaw as AleoTokenAccountRaw;
  aleoTokenAccountRaw.transparentBalance = aleoTokenAccount.transparentBalance.toString();
  aleoTokenAccountRaw.privateBalance = aleoTokenAccount.privateBalance?.toString() ?? null;
  aleoTokenAccountRaw.unspentPrivateRecords = aleoTokenAccount.unspentPrivateRecords
    ? JSON.stringify(aleoTokenAccount.unspentPrivateRecords)
    : null;
}

export function assignFromTokenAccountRaw(
  tokenAccountRaw: TokenAccountRaw,
  tokenAccount: TokenAccount,
): void {
  const aleoTokenAccount = tokenAccount as AleoTokenAccount;
  const aleoTokenAccountRaw = tokenAccountRaw as AleoTokenAccountRaw;
  aleoTokenAccount.transparentBalance = new BigNumber(aleoTokenAccountRaw.transparentBalance ?? 0);
  aleoTokenAccount.privateBalance = aleoTokenAccountRaw.privateBalance
    ? new BigNumber(aleoTokenAccountRaw.privateBalance)
    : null;
  aleoTokenAccount.unspentPrivateRecords = aleoTokenAccountRaw.unspentPrivateRecords
    ? JSON.parse(aleoTokenAccountRaw.unspentPrivateRecords)
    : null;
}

export function toOperationExtraRaw(extra: OperationExtra): OperationExtraRaw {
  if (!isAleoOperationExtra(extra)) {
    throw new Error("aleo: unsupported OperationExtra");
  }

  const extraRaw: AleoOperationExtraRaw = {
    functionId: extra.functionId,
    transactionType: extra.transactionType,
    ...(extra.patched !== undefined && { patched: extra.patched }),
    ...(extra.programId !== undefined && { programId: extra.programId }),
    ...(extra.validator !== undefined && { validator: extra.validator }),
    ...(extra.stakedAmount !== undefined && { stakedAmount: extra.stakedAmount.toFixed() }),
    ...(extra.broadcastHash !== undefined && { broadcastHash: extra.broadcastHash }),
  };

  return extraRaw;
}

export function fromOperationExtraRaw(extraRaw: OperationExtraRaw): OperationExtra {
  if (!isAleoOperationExtraRaw(extraRaw)) {
    throw new Error("aleo: unsupported OperationExtraRaw");
  }

  const extra: AleoOperationExtra = {
    functionId: extraRaw.functionId,
    transactionType: extraRaw.transactionType,
    ...(extraRaw.patched !== undefined && { patched: extraRaw.patched }),
    ...(extraRaw.programId !== undefined && { programId: extraRaw.programId }),
    ...(extraRaw.validator !== undefined && { validator: extraRaw.validator }),
    ...(extraRaw.stakedAmount !== undefined && {
      stakedAmount: new BigNumber(extraRaw.stakedAmount),
    }),
    ...(extraRaw.broadcastHash !== undefined && { broadcastHash: extraRaw.broadcastHash }),
  };

  return extra;
}
