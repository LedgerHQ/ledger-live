import type { AccountRaw, TokenAccountRaw } from "@ledgerhq/types-live";
import { Currency } from "../enum/Currency";

const address = "0x000000000000000000000000000000000000C7A1";
const accountId = `js:2:ethereum:${address}:`;
const weth: TokenAccountRaw = {
  type: "TokenAccountRaw",
  id: `${accountId}+ethereum%2Ferc20%2Fweth`,
  parentId: accountId,
  tokenId: Currency.ETH_WETH.id,
  balance: "2000000000000000000",
  operations: [],
  pendingOperations: [],
};
const usdt: TokenAccountRaw = {
  type: "TokenAccountRaw",
  id: `${accountId}+ethereum%2Ferc20%2Fusd~!underscore!~tether~!underscore!~~!underscore!~erc20~!underscore!~`,
  parentId: accountId,
  tokenId: Currency.ETH_USDT.id,
  balance: "57000000",
  operations: [],
  pendingOperations: [],
};
const ethereum: AccountRaw = {
  id: accountId,
  seedIdentifier: "borrow-asset-cta-fixture",
  derivationMode: "",
  index: 0,
  freshAddress: address,
  freshAddressPath: "44'/60'/0'/0/0",
  xpub: address,
  used: true,
  blockHeight: 1,
  creationDate: "2026-01-01T00:00:00.000Z",
  currencyId: Currency.ETH.id,
  balance: "3000000000000000000",
  operations: [],
  pendingOperations: [],
  subAccounts: [weth, usdt],
};

export const BORROW_ASSET_CTA_ACCOUNTS = [{ version: 1, data: ethereum }];

const UNKNOWN_EXPLORER = { explorerId: "e2e_no_sync", retries: 0 };

/** Makes every Ethereum sync fail, so the seeded balances are never replaced by on-chain ones. */
export const BORROW_ASSET_CTA_NO_SYNC_CONFIG = {
  config_currency_ethereum: { node: UNKNOWN_EXPLORER, explorer: UNKNOWN_EXPLORER },
};
