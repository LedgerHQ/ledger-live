import { Account, AccountLike, WalletApiAccountId } from "@ledgerhq/types-live";
import { accountToWalletAPIAccount, getAccountIdFromWalletAccountId } from "../converters";
import { getMainAccount, getParentAccount, makeEmptyTokenAccount } from "../../account/index";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { type AccountNamesState } from "@domain/entity-account-name";
import { WalletAPIContext } from "./context";

export async function receiveOnAccountLogic(
  accountNames: AccountNamesState,
  { manifest, accounts, tracking }: WalletAPIContext,
  walletAccountId: WalletApiAccountId,
  uiNavigation: (
    account: AccountLike,
    parentAccount: Account | undefined,
    accountAddress: string,
  ) => Promise<string>,
  tokenCurrency?: string,
): Promise<string> {
  tracking.receiveRequested(manifest);

  const accountId = getAccountIdFromWalletAccountId(walletAccountId);
  if (!accountId) {
    tracking.receiveFail(manifest);
    throw new Error(`accountId ${walletAccountId} unknown`);
  }

  const account = accounts.find(account => account.id === accountId);

  if (!account) {
    tracking.receiveFail(manifest);
    throw new Error("Account required");
  }

  const parentAccount = getParentAccount(account, accounts);
  const mainAccount = getMainAccount(account, parentAccount);
  const currency = tokenCurrency ? await getCryptoAssetsStore().findTokenById(tokenCurrency) : null;
  const receivingAccount = currency ? makeEmptyTokenAccount(mainAccount, currency) : account;
  const accountAddress = accountToWalletAPIAccount(accountNames, account, parentAccount).address;
  return uiNavigation(receivingAccount, parentAccount, accountAddress);
}
