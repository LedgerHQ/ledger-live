import { bip32asBuffer } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { listCryptoCurrencies } from "@ledgerhq/ledger-wallet-framework/currencies";
import {
  getAddressFormatDerivationMode,
  getDerivationModesForCurrency,
  getDerivationScheme,
  runDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import type { DerivationMode } from "@ledgerhq/types-live";
import { getSerializedAddressParameters } from "./exchange";

const FORMAT_CODES = new Map([
  ["legacy", 0],
  ["p2sh", 1],
  ["bech32", 2],
  ["bitcoin_cash", 3],
  ["bech32m", 4],
]);

const serializeFromDerivationMode = (
  path: string,
  derivationMode: DerivationMode,
  addressFormat?: string,
): Buffer => {
  const format =
    addressFormat && FORMAT_CODES.has(addressFormat)
      ? addressFormat
      : getAddressFormatDerivationMode(derivationMode);
  const code = FORMAT_CODES.get(format);
  if (code === undefined) throw new Error(`unsupported format ${format}`);
  return Buffer.concat([Buffer.from([code]), bip32asBuffer(path)]);
};

const accountPaths = listCryptoCurrencies(true)
  .filter(currency => currency.family === "bitcoin")
  .flatMap(currency =>
    getDerivationModesForCurrency(currency).flatMap(derivationMode =>
      [
        { account: 0, node: 0, address: 0 },
        { account: 3, node: 1, address: 7 },
      ].map(indexes => ({
        currencyId: currency.id,
        derivationMode,
        path: runDerivationScheme(
          getDerivationScheme({ derivationMode, currency }),
          currency,
          indexes,
        ),
      })),
    ),
  );

describe("getSerializedAddressParameters", () => {
  it.each(accountPaths)(
    "serializes the $currencyId $derivationMode account path $path as its derivation mode did",
    ({ currencyId, derivationMode, path }) => {
      expect(getSerializedAddressParameters({ freshAddressPath: path })).toEqual(
        serializeFromDerivationMode(path, derivationMode),
      );
      expect(getSerializedAddressParameters({ freshAddressPath: path }, currencyId)).toEqual(
        serializeFromDerivationMode(path, derivationMode, currencyId),
      );
    },
  );

  it.each([
    ["44'/0'/0'/0/0", 0],
    ["49'/0'/0'/0/0", 1],
    ["84'/0'/0'/0/0", 2],
    ["86'/0'/0'/0/0", 4],
    ["1'/0'/0'/0/0", 0],
  ])("prefixes the path %s with the address format %i of its purpose", (path, code) => {
    expect(getSerializedAddressParameters({ freshAddressPath: path })).toEqual(
      Buffer.concat([Buffer.from([code]), bip32asBuffer(path)]),
    );
  });

  it.each([
    ["legacy", 0],
    ["p2sh", 1],
    ["bech32", 2],
    ["bitcoin_cash", 3],
    ["bech32m", 4],
  ])("encodes an explicitly requested %s address as %i", (addressFormat, code) => {
    expect(
      getSerializedAddressParameters({ freshAddressPath: "84'/0'/0'/0/0" }, addressFormat)[0],
    ).toBe(code);
  });
});
