/**
 * The id of the account `app.init` loaded for a ledger currency id, so specs reference the app's
 * real ids without hardcoding seed-derived addresses.
 */
export const getLoadedAccountId = (currencyId: string): string => {
  const id = app.loadedAccounts.find(account => account.currencyId === currencyId)?.id;
  if (!id) throw new Error(`No "${currencyId}" account was loaded`);
  return id;
};

type GetLoadedTokenAccountIdOptions = {
  parentCurrencyId: string;
  tokenId: string;
};

export const getLoadedTokenAccountId = (options: GetLoadedTokenAccountIdOptions): string => {
  const { parentCurrencyId, tokenId } = options;
  const parent = app.loadedAccounts.find(account => account.currencyId === parentCurrencyId);
  const id = parent?.subAccounts?.find(subAccount => subAccount.tokenId === tokenId)?.id;
  if (!id) throw new Error(`No "${tokenId}" sub-account was loaded`);
  return id;
};
