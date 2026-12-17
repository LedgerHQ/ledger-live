import type { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";

/** Asks for the shielded address the device derives from the account's transparent path. */
export type ShieldedGetAddressParams = { shielded: true };

export const SHIELDED_GET_ADDRESS_PARAMS: ShieldedGetAddressParams = { shielded: true };

export const requestsShieldedAddress = (options: GetAddressOptions): boolean =>
  "shielded" in options && options.shielded === true;
