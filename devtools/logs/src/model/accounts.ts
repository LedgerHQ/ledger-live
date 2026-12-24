import {
  findCryptoCurrencyById,
  getAddressExplorer,
  getDefaultExplorerView,
  type CryptoCurrency,
} from "@domain/entity-currency-crypto";

export type LoggedAccount = Readonly<{
  id: string;
  currencyId: string;
  currency: CryptoCurrency | undefined;
  xpubOrAddress: string;
  derivation: string;
  explorerUrl: string | undefined;
}>;

/** Families whose account id holds an xpub or a public key, which explorers cannot open. */
const FAMILIES_WITHOUT_ADDRESS = new Set([
  "aptos",
  "bitcoin",
  "cardano",
  "concordium",
  "internet_computer",
  "kaspa",
  "stacks",
  "tezos",
  "ton",
  "zcash",
]);
const ACCOUNT_ID_MIN_PARTS = 5;
const PREVIEW_SIDE_CHARS = 8;

function getExplorerUrl(currency: CryptoCurrency | undefined, address: string) {
  if (!currency || FAMILIES_WITHOUT_ADDRESS.has(currency.family)) return undefined;
  const url = getAddressExplorer(getDefaultExplorerView(currency), address);
  // Mintscan has addresses under /address, not /validators
  return url?.replace("validators", "address");
}

/** Reads a legacy account id, `js:2:ethereum:0x…:`. */
export function parseAccountId(id: string): LoggedAccount | undefined {
  const parts = id.split(":");
  if (parts.length < ACCOUNT_ID_MIN_PARTS) return undefined;
  const [, , currencyId, encodedAddress, derivation] = parts;
  const xpubOrAddress = encodedAddress.replaceAll("~!colons!~", "::");
  const currency = findCryptoCurrencyById(currencyId);
  return {
    id,
    currencyId,
    currency,
    xpubOrAddress,
    derivation,
    explorerUrl: getExplorerUrl(currency, xpubOrAddress),
  };
}

export function shortenAddress(address: string): string {
  if (address.length <= PREVIEW_SIDE_CHARS * 2) return address;
  return `${address.slice(0, PREVIEW_SIDE_CHARS)}...${address.slice(-PREVIEW_SIDE_CHARS)}`;
}

/** An `app.json` that opens Ledger Wallet with these accounts, watch only. */
export function buildAppJson(accounts: readonly LoggedAccount[]): string {
  return JSON.stringify({
    data: {
      settings: { hasCompletedOnboarding: true },
      user: { id: "_" },
      accounts: accounts.map(({ id, currencyId, xpubOrAddress, derivation }) => ({
        data: {
          id,
          seedIdentifier: xpubOrAddress,
          xpub: xpubOrAddress,
          derivationMode: derivation,
          index: 0,
          freshAddress: xpubOrAddress,
          freshAddressPath: "0'/0'/0'/0/0",
          name: `${currencyId} ${shortenAddress(xpubOrAddress)}`,
          balance: "0",
          blockHeight: 0,
          currencyId,
          operations: [],
          pendingOperations: [],
          swapHistory: [],
          lastSyncDate: "0",
        },
      })),
    },
  });
}
