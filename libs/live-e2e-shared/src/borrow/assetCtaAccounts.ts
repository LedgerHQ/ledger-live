import type { AccountRaw, TokenAccountRaw } from "@ledgerhq/types-live";

export const BORROW_ASSET_CTA_COLLATERAL = "ethereum/erc20/wrapped_eth";
export const BORROW_ASSET_CTA_LOAN = "ethereum/erc20/usd_tether__erc20_";

const address = "0x000000000000000000000000000000000000C7A1";
const accountId = `js:2:ethereum:${address}:`;
const weth: TokenAccountRaw = {
  type: "TokenAccountRaw",
  id: `${accountId}+ethereum%2Ferc20%2Fwrapped~!underscore!~eth`,
  parentId: accountId,
  tokenId: BORROW_ASSET_CTA_COLLATERAL,
  balance: "2000000000000000000",
  operations: [],
  pendingOperations: [],
};
const usdt: TokenAccountRaw = {
  type: "TokenAccountRaw",
  id: `${accountId}+ethereum%2Ferc20%2Fusd~!underscore!~tether~!underscore!~~!underscore!~erc20~!underscore!~`,
  parentId: accountId,
  tokenId: BORROW_ASSET_CTA_LOAN,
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
  currencyId: "ethereum",
  balance: "3000000000000000000",
  operations: [],
  pendingOperations: [],
  subAccounts: [weth, usdt],
};

export const BORROW_ASSET_CTA_ACCOUNTS = [{ version: 1, data: ethereum }];
