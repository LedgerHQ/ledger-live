import type { ChainwatchNetwork, Account } from "@ledgerhq/types-live";
import { getAccountBridge } from "../bridge/index";
import ChainwatchAccountManager from "./ChainwatchAccountManager";

const hexAddressPattern = /^0x[0-9a-f]+$/i;

export type TransactionsAlertsAddress = {
  currencyId: string;
  address: string;
};

export const getTransactionsAlertsAddressKey = (currencyId: string, address: string) =>
  `${currencyId}:${hexAddressPattern.test(address) ? address.toLowerCase() : address}`;

const getAddressKey = ({ currencyId, address }: TransactionsAlertsAddress) =>
  getTransactionsAlertsAddressKey(currencyId, address);

export const deduplicateTransactionsAlertsAddresses = (addresses: TransactionsAlertsAddress[]) =>
  Array.from(new Map(addresses.map(address => [getAddressKey(address), address])).values());

export type TransactionsAlertsAddressesByAccount = Record<string, TransactionsAlertsAddress[]>;

const maxRememberedAddressesPerAccount = 100;

const resolveAccountAddresses = async (account: Account): Promise<TransactionsAlertsAddress[]> => {
  const bridge = await getAccountBridge(account);
  const addresses = await bridge.getAddressesToWatch(account);
  return addresses.map(address => ({ currencyId: account.currency.id, address }));
};

const freshAddressOf = (account: Account): TransactionsAlertsAddress[] =>
  account.freshAddress ? [{ currencyId: account.currency.id, address: account.freshAddress }] : [];

const rememberAddresses = (
  watched: TransactionsAlertsAddress[],
  resolved: TransactionsAlertsAddress[],
) => {
  const resolvedKeys = new Set(resolved.map(getAddressKey));
  const remembered = watched.filter(address => !resolvedKeys.has(getAddressKey(address)));
  return [
    ...remembered.slice(-maxRememberedAddressesPerAccount),
    ...deduplicateTransactionsAlertsAddresses(resolved),
  ];
};

/**
 * Returns a function giving the addresses to watch for each account. It only resolves account
 * objects it has not seen. An address an account stops returning stays watched (the 100 most
 * recently returned per account), so an address emptied by a pending send still classifies it.
 * An account that cannot be resolved keeps its watched addresses, or else its fresh address.
 * Removed accounts are dropped. Calls run one after the other.
 */
export const createTransactionsAlertsAddressesTracker = () => {
  const resolvedByAccount = new WeakMap<Account, TransactionsAlertsAddress[]>();
  let watched: TransactionsAlertsAddressesByAccount = {};
  let queue: Promise<unknown> = Promise.resolve();

  const track = async (accounts: Account[]) => {
    const changedAccounts = accounts.filter(account => !resolvedByAccount.has(account));
    const results = await Promise.allSettled(changedAccounts.map(resolveAccountAddresses));
    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        resolvedByAccount.set(changedAccounts[index], result.value);
      } else {
        console.warn("Transactions alerts: cannot resolve the addresses to watch", result.reason);
      }
    });
    watched = Object.fromEntries(
      accounts.map(account => {
        const previous = watched[account.id];
        const resolved = resolvedByAccount.get(account);
        if (!resolved) return [account.id, previous ?? freshAddressOf(account)];
        return [account.id, rememberAddresses(previous ?? [], resolved)];
      }),
    );
    return watched;
  };

  return (accounts: Account[]): Promise<TransactionsAlertsAddressesByAccount> => {
    const result = queue.then(() => track(accounts));
    queue = result.catch(() => undefined);
    return result;
  };
};

/** The addresses of `accounts` only, so a removed account is never sent again. */
export const flattenTransactionsAlertsAddresses = (
  addressesByAccount: TransactionsAlertsAddressesByAccount,
  accounts: Account[],
) =>
  deduplicateTransactionsAlertsAddresses(
    accounts.flatMap(({ id }) => addressesByAccount[id] ?? []),
  );

const formatAddressesByCurrencies = (
  newAddresses: TransactionsAlertsAddress[],
  removedAddresses: TransactionsAlertsAddress[],
) => {
  const addressesByCurrencies: Record<
    string,
    { newAddresses: TransactionsAlertsAddress[]; removedAddresses: TransactionsAlertsAddress[] }
  > = {};

  for (const newAddress of newAddresses) {
    if (!addressesByCurrencies[newAddress.currencyId]) {
      addressesByCurrencies[newAddress.currencyId] = { newAddresses: [], removedAddresses: [] };
    }
    addressesByCurrencies[newAddress.currencyId].newAddresses.push(newAddress);
  }
  for (const removedAddress of removedAddresses) {
    if (!addressesByCurrencies[removedAddress.currencyId]) {
      addressesByCurrencies[removedAddress.currencyId] = {
        newAddresses: [],
        removedAddresses: [],
      };
    }
    addressesByCurrencies[removedAddress.currencyId].removedAddresses.push(removedAddress);
  }

  return addressesByCurrencies;
};

export const getSupportedChainsAccounts = (
  userId: string,
  chainwatchBaseUrl: string,
  supportedChains: ChainwatchNetwork[],
) => {
  return Promise.all(
    supportedChains.map(supportedChain => {
      const accountManager = new ChainwatchAccountManager(
        chainwatchBaseUrl,
        userId,
        supportedChain,
      );
      return accountManager.getChainwatchAccount();
    }),
  );
};

export const reconcileTransactionsAlertsAddresses = async (
  userId: string,
  chainwatchBaseUrl: string,
  supportedChains: ChainwatchNetwork[],
  addresses: TransactionsAlertsAddress[],
  previousAddresses: TransactionsAlertsAddress[],
) => {
  const addressesToRegister = deduplicateTransactionsAlertsAddresses(addresses);
  const addressKeys = new Set(addressesToRegister.map(getAddressKey));
  const removedAddresses = deduplicateTransactionsAlertsAddresses(
    previousAddresses.filter(address => !addressKeys.has(getAddressKey(address))),
  );
  const addressesByCurrencies = formatAddressesByCurrencies(addressesToRegister, removedAddresses);

  for (const [currencyId, currencyAddresses] of Object.entries(addressesByCurrencies)) {
    const network = supportedChains.find(
      (chain: ChainwatchNetwork) => chain.ledgerLiveId === currencyId,
    );
    if (network) {
      const accountManager = new ChainwatchAccountManager(chainwatchBaseUrl, userId, network);

      if (currencyAddresses.newAddresses.length > 0) {
        await accountManager.setupChainwatchAccount();
      } else if (!(await accountManager.loadChainwatchAccount())) {
        continue;
      }
      await accountManager.removeAddresses(
        currencyAddresses.removedAddresses.map(({ address }) => address),
      );
      await accountManager.registerNewAddresses(
        currencyAddresses.newAddresses.map(({ address }) => address),
      );
    }
  }
};

export const deleteUserChainwatchAccounts = async (
  userId: string,
  chainwatchBaseUrl: string,
  supportedChains: ChainwatchNetwork[],
) => {
  for (const supportedChain of supportedChains) {
    const accountManager = new ChainwatchAccountManager(chainwatchBaseUrl, userId, supportedChain);

    const chainwatchAccount = await accountManager.getChainwatchAccount();
    if (chainwatchAccount) {
      await accountManager.removeChainwatchAccount();
    }
  }
};
