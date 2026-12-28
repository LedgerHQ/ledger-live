import {
  Account,
  AccountBridge,
  AccountLike,
  SignedOperation,
  WalletApiAccountId,
} from "@ledgerhq/types-live";
import {
  getWalletAPITransactionSignFlowInfos,
  getAccountIdFromWalletAccountId,
} from "../converters";
import { WalletAPITransaction } from "../types";
import {
  isTokenAccount,
  getMainAccount,
  getParentAccount,
  makeEmptyTokenAccount,
} from "../../account/index";
import { getAccountBridge } from "../../bridge/index";
import { Transaction } from "../../coin-modules/transaction-types";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { WalletAPIContext } from "./context";
import { withLiveAppContext } from "../blindSigningContext";

export async function signTransactionLogic(
  { manifest, accounts, tracking }: WalletAPIContext,
  walletAccountId: WalletApiAccountId,
  transaction: WalletAPITransaction,
  uiNavigation: (
    account: AccountLike,
    parentAccount: Account | undefined,
    signFlowInfos: {
      canEditFees: boolean;
      hasFeesProvided: boolean;
      liveTx: Partial<Transaction>;
    },
  ) => Promise<SignedOperation>,
  tokenCurrency?: string,
  isEmbeddedSwap?: boolean,
  partner?: string,
  swapEntryPoint?: string,
): Promise<SignedOperation> {
  return withLiveAppContext(manifest, async () => {
    tracking.signTransactionRequested(manifest, isEmbeddedSwap, partner, swapEntryPoint);

    if (!transaction) {
      tracking.signTransactionFail(manifest, isEmbeddedSwap, partner, swapEntryPoint);
      throw new Error("Transaction required");
    }

    const accountId = getAccountIdFromWalletAccountId(walletAccountId);
    if (!accountId) {
      tracking.signTransactionFail(manifest, isEmbeddedSwap, partner, swapEntryPoint);
      throw new Error(`accountId ${walletAccountId} unknown`);
    }

    const account = accounts.find(account => account.id === accountId);

    if (!account) {
      tracking.signTransactionFail(manifest, isEmbeddedSwap, partner, swapEntryPoint);
      throw new Error("Account required");
    }

    const parentAccount = getParentAccount(account, accounts);

    // The family of the bridge that serves the account, which the converted transaction
    // carries: `zcash` for Zcash, whose live apps name it `bitcoin`.
    const accountCurrency = isTokenAccount(account) ? parentAccount?.currency : account.currency;
    const accountFamily = accountCurrency?.family;

    const mainAccount = getMainAccount(account, parentAccount);
    const currency = tokenCurrency
      ? await getCryptoAssetsStore().findTokenById(tokenCurrency)
      : null;
    const signerAccount = currency ? makeEmptyTokenAccount(mainAccount, currency) : account;

    const { canEditFees, liveTx, hasFeesProvided } = await getWalletAPITransactionSignFlowInfos({
      walletApiTransaction: transaction,
      account: mainAccount,
    });

    if (accountFamily !== liveTx.family) {
      throw new Error(
        `Account and transaction must be from the same family. Account family: ${accountFamily}, Transaction family: ${liveTx.family}`,
      );
    }

    return uiNavigation(signerAccount, parentAccount, {
      canEditFees,
      liveTx,
      hasFeesProvided,
    });
  });
}

/**
 * Turns the transaction a live app sends to `transaction.sign` into a bridge transaction.
 * The recipient is set first, on its own, because setting it can reset other fields.
 */
export async function prepareSignTransaction(
  account: AccountLike,
  parentAccount: Account | undefined,
  liveTx: Partial<Transaction>,
): Promise<Transaction> {
  const bridge: AccountBridge<Transaction> = await getAccountBridge(account, parentAccount);
  const initialTx = bridge.createTransaction(account);
  const { recipient, ...txData } = liveTx;
  const txWithRecipient = bridge.updateTransaction(initialTx, {
    recipient,
    subAccountId: isTokenAccount(account) ? account.id : undefined,
  });

  return bridge.updateTransaction(txWithRecipient, txData);
}
