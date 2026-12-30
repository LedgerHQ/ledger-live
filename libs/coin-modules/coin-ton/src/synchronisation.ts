import type { AccountId, TokenCurrencyId, TokenAccountId } from "@ledgerhq/types-live";
import {
  decodeAccountId,
  decodeTokenAccountId,
  emptyHistoryCache,
  encodeAccountId,
  encodeTokenAccountId,
  getSyncHash,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import {
  AccountShapeInfo,
  GetAccountShape,
  makeSync,
  mergeOps,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { decodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { WalletContractV4 } from "@ton/ton";
import BigNumber from "bignumber.js";
import flatMap from "lodash/flatMap";
import {
  fetchAccountInfo,
  fetchAdjacentTransactions,
  fetchJettonWallets,
  fetchLastBlockNumber,
} from "./bridge/bridgeHelpers/api";
import { TonJettonTransfer, TonTransactionsList } from "./bridge/bridgeHelpers/api.types";
import { jettonOutcomeReader, type ReadOutcomes } from "./bridge/bridgeHelpers/jettonOutcomes";
import {
  getJettonTransfers,
  getTransactions,
  mapJettonTxToOps,
  mapRejectedJettonSendToOps,
  mapTxToOps,
} from "./bridge/bridgeHelpers/txn";
import type { TonCoinConfig, TonContext } from "./config";
import { mergeFailedAttempts } from "./logic/failedSend";
import { getNodeUrl } from "./tuning";
import { TonAccount, TonOperation, TonSubAccount } from "./types";

export const makeGetAccountShape = (context: TonContext): GetAccountShape<TonAccount> => {
  // Per indexer: an outcome or a message hash read from one indexer says nothing about another.
  const jettonTxMessageHashes = new Map<string, Map<string, string>>();
  const readJettonOutcomes = jettonOutcomeReader(context.logger);

  return async (info, { blacklistedTokenIds }) => {
    const config = await context.config(info.currency.id);
    const url = getNodeUrl(config);
    let messageHashes = jettonTxMessageHashes.get(url);
    if (!messageHashes) {
      messageHashes = new Map();
      jettonTxMessageHashes.set(url, messageHashes);
    }
    return getAccountShapeWith(
      config,
      context.logger,
      readJettonOutcomes(config),
      messageHashes,
      info,
      blacklistedTokenIds,
    );
  };
};

async function getAccountShapeWith(
  config: TonCoinConfig,
  logger: TonContext["logger"],
  readJettonOutcomes: ReadOutcomes,
  jettonTxMessageHashesMap: Map<string, string>,
  info: AccountShapeInfo<TonAccount>,
  blacklistedTokenIds: string[] | undefined,
): Promise<Partial<TonAccount>> {
  let address = info.address;
  const { rest, currency, derivationMode, initialAccount } = info;

  const publicKey = reconciliatePubkey(rest?.publicKey, initialAccount);

  // handle when address is pubkey, can happen when accounts imported using accountID
  if (publicKey === address) {
    address = WalletContractV4.create({
      workchain: 0,
      publicKey: Buffer.from(publicKey, "hex"),
    }).address.toString({ bounceable: false, urlSafe: true });
    // update the account info with the correct address
    info.address = address;
  }

  const blockHeight = await fetchLastBlockNumber(config);
  const accountId = encodeAccountId({
    type: "js",
    version: "2",
    currencyId: currency.id,
    xpubOrAddress: publicKey,
    derivationMode,
  });

  logger("ton", `Generating account shape for ${address}`);
  const syncHash = await getSyncHash(currency.id, blacklistedTokenIds);
  const shouldSyncFromScratch = syncHash !== initialAccount?.syncHash;

  const newTxs: TonTransactionsList = { transactions: [], address_book: {} };
  const newJettonTxs: TonJettonTransfer[] = [];
  const oldOps = (initialAccount?.operations ?? []) as TonOperation[];
  const { last_transaction_lt, balance } = await fetchAccountInfo(config, address);
  // if last_transaction_lt is empty, then there are no transactions in account (as well in token accounts)
  if (last_transaction_lt) {
    if (oldOps.length === 0 || shouldSyncFromScratch) {
      const [tmpTxs, tmpJettonTxs] = await Promise.all([
        getTransactions(config, address),
        getJettonTransfers(config, address),
      ]);

      newTxs.transactions.push(...tmpTxs.transactions);
      newTxs.address_book = { ...newTxs.address_book, ...tmpTxs.address_book };
      newJettonTxs.push(...tmpJettonTxs);
    } else {
      // if they are the same, we have no new ops (including tokens)
      if (oldOps[0].extra.lt !== last_transaction_lt) {
        const [tmpTxs, tmpJettonTxs] = await Promise.all([
          getTransactions(config, address, oldOps[0].extra.lt),
          getJettonTransfers(config, address, oldOps[0].extra.lt),
        ]);
        newTxs.transactions.push(...tmpTxs.transactions);
        newTxs.address_book = { ...newTxs.address_book, ...tmpTxs.address_book };
        newJettonTxs.push(...tmpJettonTxs);
      }
    }
  }

  await fetchJettonMessageHashes(config, logger, newJettonTxs, jettonTxMessageHashesMap);

  const { deliveryFailed, rejectedSends } = await readJettonOutcomes(
    address,
    newTxs.transactions,
    newJettonTxs,
  );
  const newOps = flatMap(
    mergeFailedAttempts(newTxs.transactions),
    mapTxToOps(accountId, address, newTxs.address_book),
  );
  const jettonOpsMapper = mapJettonTxToOps(
    accountId,
    address,
    newTxs.address_book,
    jettonTxMessageHashesMap,
    deliveryFailed,
  );
  const rejectedSendOpsMapper = mapRejectedJettonSendToOps(accountId, address, newTxs.address_book);
  const newJettonOps = (
    await Promise.all([
      ...newJettonTxs.map(jettonOpsMapper),
      ...rejectedSends.map(rejectedSendOpsMapper),
    ])
  )
    .flat()
    .sort((a, b) => b.date.getTime() - a.date.getTime());
  const operations = shouldSyncFromScratch ? newOps : mergeOps(oldOps, newOps);

  const subAccounts = await getSubAccounts(
    config,
    info,
    accountId,
    newJettonOps,
    blacklistedTokenIds,
    shouldSyncFromScratch,
  );

  const toReturn = {
    id: accountId,
    balance: new BigNumber(balance),
    spendableBalance: new BigNumber(balance),
    operations,
    operationsCount: operations.length,
    subAccounts,
    blockHeight,
    xpub: publicKey,
    lastSyncDate: new Date(),
  } as Partial<TonAccount>;
  return toReturn;
}

/** Caches the hash of the message that started each jetton transfer. */
async function fetchJettonMessageHashes(
  config: TonCoinConfig,
  logger: TonContext["logger"],
  transfers: TonJettonTransfer[],
  messageHashes: Map<string, string>,
): Promise<void> {
  for (const { transaction_hash: hash } of transfers) {
    if (messageHashes.has(hash)) continue;
    try {
      const res = await fetchAdjacentTransactions(config, hash);
      const messageHash = res.transactions.at(0)?.in_msg?.hash;
      if (messageHash) messageHashes.set(hash, messageHash);
    } catch (error) {
      logger("ton", `Error processing ton jetton hash ${hash}: ${String(error)}`);
    }
  }
}

const getSubAccountShape = async (
  config: TonCoinConfig,
  info: AccountShapeInfo,
  parentId: AccountId,
  token: TokenCurrency,
  ops: TonOperation[],
  shouldSyncFromScratch: boolean,
): Promise<Partial<TonSubAccount>> => {
  const walletsInfo = await fetchJettonWallets(config, {
    address: info.address,
    jettonMaster: token.contractAddress,
  });

  if (walletsInfo.length !== 1) throw new Error("[ton] unexpected api response");
  const { balance, address: jettonWallet } = walletsInfo[0];
  const tokenAccountId = encodeTokenAccountId(parentId, token);
  const oldOps = info.initialAccount?.subAccounts?.find(a => a.id === tokenAccountId)?.operations;
  const operations = !oldOps || shouldSyncFromScratch ? ops : mergeOps(oldOps, ops);
  const maybeExistingSubAccount =
    info.initialAccount &&
    info.initialAccount.subAccounts &&
    info.initialAccount.subAccounts.find(a => a.id === tokenAccountId);

  return {
    type: "TokenAccount",
    id: tokenAccountId,
    parentId,
    token,
    balance: new BigNumber(balance),
    spendableBalance: new BigNumber(balance),
    operations,
    operationsCount: operations.length,
    pendingOperations: maybeExistingSubAccount ? maybeExistingSubAccount.pendingOperations : [],
    creationDate: operations.length > 0 ? operations[operations.length - 1].date : new Date(),
    balanceHistoryCache: emptyHistoryCache, // calculated in the jsHelpers
    swapHistory: maybeExistingSubAccount ? maybeExistingSubAccount.swapHistory : [],
    jettonWallet, // Address of the jetton wallet contract that holds the token balance and handles transfers
  };
};

async function getSubAccounts(
  config: TonCoinConfig,
  info: AccountShapeInfo,
  accountId: AccountId,
  newOps: TonOperation[],
  blacklistedTokenIds: TokenCurrencyId[] = [],
  shouldSyncFromScratch: boolean,
): Promise<Partial<TonSubAccount>[]> {
  const opsPerToken = new Map<TokenCurrency, TonOperation[]>();
  for (const op of newOps) {
    const { accountId: tokenAccountId } = decodeOperationId(op.id);
    const { token } = await decodeTokenAccountId(tokenAccountId);
    if (!token || blacklistedTokenIds.includes(token.id)) continue;
    if (!opsPerToken.has(token)) opsPerToken.set(token, []);
    opsPerToken.get(token)?.push(op);
  }
  const subAccountsPromises: Promise<Partial<TonSubAccount>>[] = [];
  for (const [token, ops] of opsPerToken.entries()) {
    subAccountsPromises.push(
      getSubAccountShape(config, info, accountId, token, ops, shouldSyncFromScratch),
    );
  }
  return Promise.all(subAccountsPromises);
}

export const postSync = (initial: TonAccount, synced: TonAccount): TonAccount => {
  // Set of ids from the already existing subAccount from previous sync
  const initialSubAccountsIds = new Set<TokenAccountId>();
  for (const subAccount of initial.subAccounts || []) {
    initialSubAccountsIds.add(subAccount.id);
  }

  const initialPendingOperations = initial.pendingOperations || [];
  const { operations } = synced;
  // A failed send is a FEES operation: only its hash matches the pending OUT.
  const pendingOperations = initialPendingOperations.filter(
    op => !operations.some(o => o.id === op.id || (o.hasFailed && o.hash === op.hash)),
  );
  // Set of hashes from the pending operations of the main account
  const coinPendingOperationsHashes = new Set();
  for (const op of pendingOperations) {
    coinPendingOperationsHashes.add(op.hash);
  }

  return {
    ...synced,
    pendingOperations,
    subAccounts: synced.subAccounts?.map(subAccount => {
      // If the subAccount is new, just return the freshly synced subAccount
      if (!initialSubAccountsIds.has(subAccount.id)) return subAccount;
      return {
        ...subAccount,
        pendingOperations: subAccount.pendingOperations.filter(
          tokenPendingOperation =>
            // if the pending operation got removed from the main account, remove it as well
            coinPendingOperationsHashes.has(tokenPendingOperation.hash) &&
            // if the transaction has been confirmed, remove it
            !subAccount.operations.some(op => op.id === tokenPendingOperation.id),
        ),
      };
    }),
  };
};

function reconciliatePubkey(publicKey?: string, initialAccount?: TonAccount): string {
  if (publicKey?.length === 64) return publicKey;
  if (initialAccount) {
    if (initialAccount.xpub?.length === 64) return initialAccount.xpub;
    const { xpubOrAddress } = decodeAccountId(initialAccount.id);
    if (xpubOrAddress.length === 64) return xpubOrAddress;
  }
  throw Error("[ton] pubkey was not properly restored");
}

export const makeAccountSync = (getAccountShape: GetAccountShape<TonAccount>) =>
  makeSync({ getAccountShape, postSync });
