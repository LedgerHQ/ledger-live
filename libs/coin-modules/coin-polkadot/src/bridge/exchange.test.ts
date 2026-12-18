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
  .filter(currency => currency.family === "polkadot")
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

describe("exchange", () => {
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

  it("should serialize address parameters when address format is not provided", () => {
    const account = { freshAddressPath: "44'/354'/0'/0'/0'" };

    const result = getSerializedAddressParameters(account);
    expect(result).toEqual(
      Buffer.from([0, 5, 128, 0, 0, 44, 128, 0, 1, 98, 128, 0, 0, 0, 128, 0, 0, 0, 128, 0, 0, 0]),
    );
  });

  it.each([
    { addressFormat: "legacy", start: 0 },
    { addressFormat: "p2sh", start: 1 },
    { addressFormat: "bech32", start: 2 },
    { addressFormat: "bitcoin_cash", start: 3 },
    { addressFormat: "bech32m", start: 4 },
  ])(
    "should serialize address parameters when address format is provided (%s)",
    ({ addressFormat, start }) => {
      const account = { freshAddressPath: "44'/354'/0'/0'/0'" };

      const result = getSerializedAddressParameters(account, addressFormat);
      expect(result).toEqual(
        Buffer.from([
          start,
          5,
          128,
          0,
          0,
          44,
          128,
          0,
          1,
          98,
          128,
          0,
          0,
          0,
          128,
          0,
          0,
          0,
          128,
          0,
          0,
          0,
        ]),
      );
    },
  );
});
