import type { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";

/** Added by the Bitcoin Cash account hook only: scan and discovery keep the format of the path. */
export type CashAddrGetAddressParams = { cashaddr: true };

export const CASHADDR_GET_ADDRESS_PARAMS: CashAddrGetAddressParams = { cashaddr: true };

export const requestsCashAddr = (options: GetAddressOptions): boolean =>
  "cashaddr" in options && options.cashaddr === true;
