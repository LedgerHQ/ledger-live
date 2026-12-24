import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  decodeTokenAccountId,
  emptyHistoryCache,
  encodeTokenAccountId,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import type { CryptoCurrency, TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import type { Account, TokenAccount, AccountId } from "@ledgerhq/types-live";
import { utils as TyphonUtils } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import groupBy from "lodash/groupBy";
import keyBy from "lodash/keyBy";
import { APITransaction } from "./api/api-types";
import { mergeRefetchedOperations } from "./mergeRefetchedOperations";
import { getAccountChange, getMemoFromTx, isFailedTransaction, isHexString } from "./logic";
import { CardanoOperation, CardanoOperationExtra, PaymentCredential, Token } from "./types";

export const getTokenAssetId = ({
  policyId,
  assetName,
}: {
  policyId: string;
  assetName: string;
}): string => `${policyId}${assetName}`;

export const decodeTokenAssetId = (id: string): { policyId: string; assetName: string } => {
  const policyId = id.slice(0, 56);
  const assetName = id.slice(56);
  return { policyId, assetName };
};

export const decodeTokenCurrencyId = (
  id: string,
): { parentCurrencyId: string; type: string; assetId: string } => {
  const [parentCurrencyId, type, assetId] = id.split("/");
  return {
    parentCurrencyId,
    type,
    assetId,
  };
};

/**
 * @returns operations of tokens that are defined in ledgerjs cryptoassets
 */
const mapTxToTokenAccountOperation = async ({
  parentAccountId,
  parentCurrency,
  newTransactions,
  accountCredentialsMap,
}: {
  parentAccountId: AccountId;
  parentCurrency: CryptoCurrency;
  newTransactions: Array<APITransaction>;
  accountCredentialsMap: Record<string, PaymentCredential>;
}): Promise<Array<CardanoOperation>> => {
  const operations: Array<CardanoOperation> = [];

  for (const tx of newTransactions) {
    const accountChange = getAccountChange(tx, accountCredentialsMap);
    for (const token of accountChange.tokens) {
      const tokenCurrency = await getCryptoAssetsStore().findTokenByAddressInCurrency(
        token.policyId,
        parentCurrency.id,
        token.assetName === "" ? undefined : token.assetName,
      );
      // skip the unsupported tokens by ledger-live
      if (tokenCurrency === null || tokenCurrency === undefined) {
        continue;
      }

      const tokenAccountId = encodeTokenAccountId(parentAccountId, tokenCurrency);

      const tokenOperationType = token.amount.lt(0) ? "OUT" : "IN";
      const memo = getMemoFromTx(tx);
      const extra: CardanoOperationExtra = {};
      if (memo) {
        extra.memo = memo;
      }
      const operation: CardanoOperation = {
        accountId: tokenAccountId,
        id: encodeOperationId(tokenAccountId, tx.hash, tokenOperationType),
        hash: tx.hash,
        type: tokenOperationType,
        fee: new BigNumber(tx.fees),
        value: token.amount.absoluteValue(),
        senders: tx.inputs.map(i =>
          isHexString(i.address)
            ? TyphonUtils.getAddressFromHex(Buffer.from(i.address, "hex")).getBech32()
            : i.address,
        ),
        recipients: tx.outputs.map(o =>
          isHexString(o.address)
            ? TyphonUtils.getAddressFromHex(Buffer.from(o.address, "hex")).getBech32()
            : o.address,
        ),
        blockHeight: tx.blockHeight,
        date: new Date(tx.timestamp),
        hasFailed: isFailedTransaction(tx),
        extra,
        blockHash: undefined,
      };
      operations.push(operation);
    }
  }

  return operations;
};

export async function buildSubAccounts({
  initialAccount,
  parentAccountId,
  parentCurrency,
  newTransactions,
  tokens,
  accountCredentialsMap,
}: {
  initialAccount: Account | undefined;
  parentAccountId: AccountId;
  parentCurrency: CryptoCurrency;
  newTransactions: Array<APITransaction>;
  tokens: Array<Token>;
  accountCredentialsMap: Record<string, PaymentCredential>;
}): Promise<Array<TokenAccount>> {
  const tokenAccountsById: Record<string, TokenAccount> = {};

  if (initialAccount && initialAccount.subAccounts) {
    for (const existingAccount of initialAccount.subAccounts) {
      if (existingAccount.type === "TokenAccount") {
        tokenAccountsById[existingAccount.id] = existingAccount;
      }
    }
  }

  const tokenOperations: Array<CardanoOperation> = await mapTxToTokenAccountOperation({
    parentAccountId,
    parentCurrency,
    newTransactions: newTransactions,
    accountCredentialsMap,
  });
  const tokenOperationsByAccId = groupBy(tokenOperations, o => o.accountId);
  const tokensBalanceByAssetId = keyBy(tokens, t => getTokenAssetId(t));
  const balanceOf = (tokenCurrency: TokenCurrency): BigNumber => {
    const { assetId } = decodeTokenCurrencyId(tokenCurrency.id);
    return tokensBalanceByAssetId[assetId]?.amount || new BigNumber(0);
  };

  const refetchedHashes = new Set(newTransactions.map(t => t.hash));
  for (const [tokenAccountId, tokenAccount] of Object.entries(tokenAccountsById)) {
    const balance = balanceOf(tokenAccount.token);
    const operations = tokenOperationsByAccId[tokenAccountId]
      ? tokenAccount.operations
      : tokenAccount.operations.filter(({ hash }) => !refetchedHashes.has(hash));
    tokenAccountsById[tokenAccountId] = {
      ...tokenAccount,
      balance,
      spendableBalance: balance,
      ...(operations.length === tokenAccount.operations.length
        ? {}
        : { operations, operationsCount: operations.length }),
    };
  }

  for (const tokenAccountId in tokenOperationsByAccId) {
    const initialTokenAccount = tokenAccountsById[tokenAccountId];
    const oldOperations = initialTokenAccount?.operations || [];
    const newOperations = tokenOperationsByAccId[tokenAccountId] || [];
    const operations = mergeRefetchedOperations(
      oldOperations,
      newOperations,
      newTransactions.map(t => t.hash),
    );
    const { token: tokenCurrency } = await decodeTokenAccountId(tokenAccountId);
    if (tokenCurrency) {
      const accountBalance = balanceOf(tokenCurrency);
      const tokenAccount: TokenAccount = {
        type: "TokenAccount",
        id: tokenAccountId,
        parentId: parentAccountId,
        token: tokenCurrency,
        balance: accountBalance,
        spendableBalance: accountBalance,
        creationDate: operations.length > 0 ? operations[operations.length - 1].date : new Date(),
        operationsCount: operations.length,
        operations,
        pendingOperations: [],
        balanceHistoryCache: emptyHistoryCache,
        swapHistory: [],
      };
      tokenAccountsById[tokenAccountId] = tokenAccount;
    }
  }
  return Object.values(tokenAccountsById);
}
