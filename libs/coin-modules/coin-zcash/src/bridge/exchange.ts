import type { Account } from "@ledgerhq/types-live";
import { bip32asBuffer } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";

const addressFormatMap = {
  legacy: 0,
  p2sh: 1,
  bech32: 2,
  bitcoin_cash: 3,
  bech32m: 4,
};
type FormatType = keyof typeof addressFormatMap;

const isFormatType = (format: string): format is FormatType =>
  Object.prototype.hasOwnProperty.call(addressFormatMap, format);

export const getSerializedAddressParameters = (
  account: Pick<Account, "freshAddressPath">,
  addressFormat?: string,
): Buffer => {
  const path = account.freshAddressPath;
  const format = addressFormat && isFormatType(addressFormat) ? addressFormat : "legacy";
  return Buffer.concat([Buffer.from([addressFormatMap[format]]), bip32asBuffer(path)]);
};
