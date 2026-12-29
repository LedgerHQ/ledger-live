import Fuse from "fuse.js";
import { AppManifest } from "../wallet-api/types";

import { FAMILIES } from "@ledgerhq/wallet-api-core";
import { reverseRecord } from "../helpers";

export const FAMILIES_MAPPING_WAPI_TO_LL = {
  ethereum: "evm",
  ripple: "xrp",
  elrond: "multiversx",
} as const;

/**
 * Ledger Wallet families the Wallet API has no family for, presented to live apps as the one
 * whose transactions and account model they share. Not reversible: a live app's "bitcoin" is
 * bitcoin, and the adapter for a Zcash account is picked from the account (see converters).
 */
const LL_ONLY_FAMILIES_MAPPING_TO_WAPI = {
  zcash: "bitcoin",
} as const;

export const FAMILIES_MAPPING_LL_TO_WAPI = {
  ...reverseRecord(FAMILIES_MAPPING_WAPI_TO_LL),
  ...LL_ONLY_FAMILIES_MAPPING_TO_WAPI,
};

/**
 * FIXME
 * This is not robust, we should have an explicit adapter between the wallet API currencies (families) and live currencies (families)
 * For example here, the `ethereum` family on `wallet-api` should be mapped to the `evm` family on LL
 */
export const WALLET_API_FAMILIES = [
  ...FAMILIES,
  ...Object.values(FAMILIES_MAPPING_WAPI_TO_LL),
  ...Object.keys(LL_ONLY_FAMILIES_MAPPING_TO_WAPI),
];

export { WALLET_API_VERSION } from "./apiVersion";

/**
 * Device apps a live app may name in `bitcoin.signPsbt` `options.hwAppId`, per account currency.
 * Without `hwAppId` the currency's own app signs. Any other name is rejected before the device
 * is used, so a live app cannot send a PSBT to an unvetted app. Security-relevant: review changes.
 */
export const BITCOIN_SIGN_PSBT_ALLOWED_APPS: Readonly<Record<string, ReadonlySet<string>>> = {
  bitcoin: new Set(["Hashi"]),
  bitcoin_testnet: new Set(["Hashi Test"]),
  bitcoin_signet: new Set(["Hashi Test"]),
};

export const BROWSE_SEARCH_OPTIONS: Fuse.IFuseOptions<AppManifest> = {
  keys: ["name", "categories"],
  threshold: 0.1,
};

export const HTTP_REGEX = new RegExp(
  /[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)?/gi,
);

export const INITIAL_PLATFORM_STATE = {
  recentlyUsed: [],
  currentAccountHist: {},
  cacheBustedLiveApps: { init: 1 },
  localLiveApp: [],
};

export const MAX_RECENTLY_USED_LENGTH = 10;

export const DAPP_DISCLAIMER_ID = "PlatformAppDisclaimer";

export const DISCOVER_STORE_KEY = "discover";

export const DISCOVER_INITIAL_CATEGORY = "all";

export const DEFAULT_MULTIBUY_APP_ID = "multibuy-v2";

export const BUY_SELL_UI_APP_ID = "buy-sell-ui";

export const CARD_APP_ID = "card-program";

export const WC_ID = "ledger-wallet-connect";

export const LEDGER_SHOP_ID = "ledger-shop";

export const INTERNAL_APP_IDS = [DEFAULT_MULTIBUY_APP_ID, BUY_SELL_UI_APP_ID, CARD_APP_ID];
