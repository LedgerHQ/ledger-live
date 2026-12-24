import BigNumber from "bignumber.js";
import type {
  Account,
  AccountBridge,
  AccountRaw,
  Operation,
  OperationRaw,
  TokenAccount,
  TokenAccountRaw,
  TransactionCommon,
} from "@ledgerhq/types-live";
import { getCurrenciesResolver } from "../currencies/resolver";
import { getCryptoAssetsStore } from "../cryptoAssetsStore";
import { emptyHistoryCache, refreshHistoryFromOperations } from "../account/balanceHistoryCache";
import {
  compressBalanceHistoryCache,
  decompressBalanceHistoryCache,
} from "../account/balanceHistoryCacheCompression";
import { isAccountEmpty } from "../account/helpers";
import { restoreAccountBalances, toAccountBalancesRaw } from "../account/balances";
import { fromNFTRaw, toNFTRaw } from "./nft";
import {
  buildSubOperationIndex,
  fromOperationRaw,
  fromSwapOperationRaw,
  toOperationRaw,
  toSwapOperationRaw,
} from "./operation";
import invariant from "invariant";

export type FromFamiliyRaw = {
  assignFromAccountRaw?: AccountBridge<TransactionCommon>["assignFromAccountRaw"];
  assignFromTokenAccountRaw?: AccountBridge<TransactionCommon>["assignFromTokenAccountRaw"];
  fromOperationExtraRaw?: AccountBridge<TransactionCommon>["fromOperationExtraRaw"];
};

// Old account data that didn't have the field yet: an account is "used" iff it isn't empty.
function resolveUsed(used: boolean | undefined, res: Account): boolean {
  return used ?? !isAccountEmpty(res);
}

// Isolated so the nested `forEach`/`if` doesn't add to `fromAccountRaw`'s own complexity --
// it is a self-contained pass, unrelated to how the rest of the account is built.
function applyAssignFromTokenAccountRaw(
  fromRaw: FromFamiliyRaw | undefined,
  res: Account,
  subAccountsRaw: AccountRaw["subAccounts"],
): void {
  if (!fromRaw?.assignFromTokenAccountRaw || !res.subAccounts) return;

  // By id, not index: a token whose lookup failed is missing from `res.subAccounts`
  const subAccountsRawById = new Map(subAccountsRaw?.map(raw => [raw.id, raw]));
  res.subAccounts.forEach(subAcc => {
    const subAccRaw = subAccountsRawById.get(subAcc.id);
    if (subAcc.type === "TokenAccount" && subAccRaw?.type === "TokenAccountRaw") {
      fromRaw.assignFromTokenAccountRaw?.(subAccRaw, subAcc);
    }
  });
}

// Isolated so the optional-field checks don't add to `fromAccountRaw`'s own complexity.
function applyOptionalFromRaw(raw: AccountRaw, res: Account): void {
  const {
    swapHistory,
    sellOperationIds,
    nfts,
    readiness,
    sequence,
    historyRecheck,
    accountModule,
  } = raw;
  if (swapHistory) res.swapHistory = swapHistory.map(fromSwapOperationRaw);
  if (sellOperationIds) res.sellOperationIds = sellOperationIds;
  if (nfts) res.nfts = nfts.map(n => fromNFTRaw(n));
  if (readiness) res.readiness = readiness;
  if (sequence !== undefined) res.sequence = sequence;
  if (historyRecheck !== undefined) res.historyRecheck = historyRecheck;
  if (accountModule) res.accountModule = accountModule;
}

export async function fromAccountRaw(
  rawAccount: AccountRaw,
  fromRaw?: FromFamiliyRaw,
): Promise<Account> {
  const {
    id,
    seedIdentifier,
    derivationMode,
    index,
    xpub,
    used,
    freshAddress,
    freshAddressPath,
    blockHeight,
    currencyId,
    feesCurrencyId,
    operations,
    operationsCount,
    pendingOperations,
    lastSyncDate,
    creationDate,
    balance,
    balanceHistoryCache,
    spendableBalance,
    balances,
    subAccounts: subAccountsRaw,
    syncHash,
  } = rawAccount;

  const store = getCryptoAssetsStore();

  // Track if any token lookup fails. Because we need to gracefully degrade to a full synchronization
  let hasTokenLookupFailure = false;

  const subAccounts = subAccountsRaw
    ? await Promise.all(
        subAccountsRaw.map(async ta => {
          if (ta.type === "TokenAccountRaw") {
            // When we load AccountRaw from the DB, we don't want to fail in case bad things happen asynchronously. therefore, we will drop the TokenAccount temporarily to not drop the main account and it will be recovered later.
            const token = await store.findTokenById(ta.tokenId).catch(() => undefined);
            if (token) {
              return await fromTokenAccountRaw(ta);
            } else {
              hasTokenLookupFailure = true;
            }
          }
        }),
      ).then(results => results.filter(Boolean))
    : undefined;

  // Built once for the whole account rather than once per operation: `fromOperationRaw` is called
  // below for every restored operation *and* every pending operation, and would otherwise rescan
  // every sub-account's operations for each of them.
  const subOperationIndex = subAccounts
    ? buildSubOperationIndex(subAccounts as TokenAccount[])
    : undefined;

  const convertOperation = (op: OperationRaw) =>
    fromOperationRaw(
      op,
      id,
      subAccounts as TokenAccount[],
      fromRaw?.fromOperationExtraRaw,
      subOperationIndex,
    );

  const currency = getCurrenciesResolver().getCryptoCurrencyById(currencyId);
  const feesCurrency = feesCurrencyId
    ? getCurrenciesResolver().findCryptoCurrencyById(feesCurrencyId) ||
      (await store.findTokenById(feesCurrencyId))
    : undefined;

  const res: Account = {
    type: "Account",
    id,
    used: false,
    // filled again below
    seedIdentifier,
    derivationMode,
    index,
    freshAddress,
    freshAddressPath,
    blockHeight,
    creationDate: new Date(creationDate || Date.now()),
    balance: new BigNumber(balance),
    spendableBalance: new BigNumber(spendableBalance || balance),
    // If a token lookup failed, set operations to empty to gracefully degrade
    operations: hasTokenLookupFailure ? [] : (operations || []).map(convertOperation),
    operationsCount: operationsCount || (operations && operations.length) || 0,
    pendingOperations: hasTokenLookupFailure ? [] : (pendingOperations || []).map(convertOperation),
    currency,
    feesCurrency,
    lastSyncDate: new Date(lastSyncDate || 0),
    swapHistory: [],
    syncHash,
    balanceHistoryCache: balanceHistoryCache
      ? decompressBalanceHistoryCache(balanceHistoryCache)
      : emptyHistoryCache,
  };
  res.balanceHistoryCache = refreshHistoryFromOperations(res);

  res.balances = restoreAccountBalances(balances, res);

  res.used = resolveUsed(used, res);

  if (xpub) {
    res.xpub = xpub;
  }

  if (subAccounts) {
    res.subAccounts = subAccounts as TokenAccount[];
  }

  applyOptionalFromRaw(rawAccount, res);

  if (fromRaw?.assignFromAccountRaw) {
    await fromRaw.assignFromAccountRaw(rawAccount, res);
  }

  applyAssignFromTokenAccountRaw(fromRaw, res, subAccountsRaw);

  return res;
}

export type ToFamiliyRaw = {
  assignToAccountRaw?: AccountBridge<TransactionCommon>["assignToAccountRaw"];
  assignToTokenAccountRaw?: AccountBridge<TransactionCommon>["assignToTokenAccountRaw"];
  toOperationExtraRaw?: AccountBridge<TransactionCommon>["toOperationExtraRaw"];
};

export function toAccountRaw(account: Account, toFamilyRaw?: ToFamiliyRaw): AccountRaw {
  const {
    id,
    seedIdentifier,
    xpub,
    used,
    derivationMode,
    index,
    freshAddress,
    freshAddressPath,
    blockHeight,
    currency,
    feesCurrency,
    creationDate,
    operationsCount,
    operations,
    pendingOperations,
    balance,
    balanceHistoryCache,
    spendableBalance,
    balances,
    subAccounts,
    swapHistory,
    sellOperationIds,
    syncHash,
    nfts,
    readiness,
    sequence,
    historyRecheck,
    accountModule,
  } = account;

  const convertOperation = (op: Operation) =>
    toOperationRaw(op, undefined, toFamilyRaw?.toOperationExtraRaw);

  const res: AccountRaw = {
    id,
    seedIdentifier,
    used,
    derivationMode,
    index,
    freshAddress,
    freshAddressPath,
    blockHeight,
    syncHash,
    creationDate: creationDate.toISOString(),
    operationsCount,
    operations: operations.map(convertOperation),
    pendingOperations: pendingOperations.map(convertOperation),
    currencyId: currency.id,
    balance: balance.toFixed(),
    spendableBalance: spendableBalance.toFixed(),
  };

  if (feesCurrency) {
    res.feesCurrencyId = feesCurrency.id;
  }

  if (balances) {
    res.balances = toAccountBalancesRaw(balances);
  }

  if (balanceHistoryCache) {
    // Compress for storage
    res.balanceHistoryCache = compressBalanceHistoryCache(balanceHistoryCache);
  }

  if (xpub) {
    res.xpub = xpub;
  }

  if (subAccounts) {
    res.subAccounts = subAccounts.map(a => toTokenAccountRaw(a, toFamilyRaw?.toOperationExtraRaw));
  }

  if (toFamilyRaw?.assignToAccountRaw) {
    toFamilyRaw.assignToAccountRaw(account, res);
  }

  if (toFamilyRaw?.assignToTokenAccountRaw && res.subAccounts) {
    res.subAccounts.forEach((subAccRaw, index) => {
      const subAcc = subAccounts?.[index];
      if (subAccRaw.type === "TokenAccountRaw" && subAcc?.type === "TokenAccount") {
        toFamilyRaw.assignToTokenAccountRaw?.(subAcc, subAccRaw);
      }
    });
  }

  if (swapHistory) {
    res.swapHistory = swapHistory.map(toSwapOperationRaw);
  }

  if (sellOperationIds) {
    res.sellOperationIds = sellOperationIds;
  }

  if (nfts) {
    res.nfts = nfts.map(n => toNFTRaw(n));
  }

  if (readiness) {
    res.readiness = readiness;
  }

  if (sequence !== undefined) {
    res.sequence = sequence;
  }

  if (historyRecheck !== undefined) {
    res.historyRecheck = historyRecheck;
  }

  if (accountModule) {
    res.accountModule = accountModule;
  }

  return res;
}

//-- TokenAccount

async function fromTokenAccountRaw(
  raw: TokenAccountRaw,
  fromOperationExtraRaw?: AccountBridge<TransactionCommon>["fromOperationExtraRaw"],
): Promise<TokenAccount> {
  const {
    id,
    parentId,
    tokenId,
    operations,
    pendingOperations,
    creationDate,
    balance,
    spendableBalance,
    balances,
    balanceHistoryCache,
    swapHistory,
  } = raw;
  const store = getCryptoAssetsStore();
  const token = await store.findTokenById(tokenId);
  invariant(token, `Token with id ${tokenId} not found`);

  const convertOperation = (op: OperationRaw) =>
    fromOperationRaw(op, id, null, fromOperationExtraRaw);

  const res: TokenAccount = {
    type: "TokenAccount",
    id,
    parentId,
    token,
    balance: new BigNumber(balance),
    spendableBalance: spendableBalance ? new BigNumber(spendableBalance) : new BigNumber(balance),
    creationDate: new Date(creationDate || Date.now()),
    operationsCount: raw.operationsCount || (operations && operations.length) || 0,
    operations: operations.map(convertOperation),
    pendingOperations: (pendingOperations || []).map(convertOperation),
    swapHistory: swapHistory?.map(fromSwapOperationRaw) || [],
    balanceHistoryCache: balanceHistoryCache
      ? decompressBalanceHistoryCache(balanceHistoryCache)
      : emptyHistoryCache,
  };
  res.balanceHistoryCache = refreshHistoryFromOperations(res as TokenAccount);
  res.balances = restoreAccountBalances(balances, res);
  return res;
}
function toTokenAccountRaw(
  ta: TokenAccount,
  toOperationExtraRaw?: AccountBridge<TransactionCommon>["toOperationExtraRaw"],
): TokenAccountRaw {
  const {
    id,
    parentId,
    token,
    operations,
    operationsCount,
    pendingOperations,
    balance,
    spendableBalance,
    balances,
    balanceHistoryCache,
    swapHistory,
  } = ta;

  const convertOperation = (op: Operation) => toOperationRaw(op, undefined, toOperationExtraRaw);

  const res: TokenAccountRaw = {
    type: "TokenAccountRaw",
    id,
    parentId,
    tokenId: token.id,
    balance: balance.toString(),
    spendableBalance: spendableBalance.toString(),
    creationDate: ta.creationDate.toISOString(),
    operationsCount,
    operations: operations.map(convertOperation),
    pendingOperations: pendingOperations.map(convertOperation),
    swapHistory: swapHistory?.map(toSwapOperationRaw),
  };

  if (balances) {
    res.balances = toAccountBalancesRaw(balances);
  }

  if (balanceHistoryCache) {
    res.balanceHistoryCache = compressBalanceHistoryCache(balanceHistoryCache);
  }

  return res;
}
