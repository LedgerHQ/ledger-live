import { listCryptoCurrencies } from "@ledgerhq/ledger-wallet-framework/currencies";
import {
  getDerivationModesForCurrency,
  getDerivationScheme,
  getSeedIdentifierDerivation,
  isNativeSegwitDerivationMode,
  isSegwitDerivationMode,
  isTaprootDerivationMode,
  runDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import type { DerivationMode } from "@ledgerhq/types-live";
import { DerivationModes, derivationModeFromPath } from "@ledgerhq/wallet-btc/index";

const walletDerivationModeOfMode = (mode: DerivationMode): DerivationModes => {
  if (isTaprootDerivationMode(mode)) return DerivationModes.TAPROOT;
  if (isNativeSegwitDerivationMode(mode)) return DerivationModes.NATIVE_SEGWIT;
  if (isSegwitDerivationMode(mode)) return DerivationModes.SEGWIT;
  return DerivationModes.LEGACY;
};

const CASHADDR: DerivationMode = "cashaddr";
const bitcoinCurrencies = listCryptoCurrencies(true).filter(
  currency => currency.family === "bitcoin",
);
const currencyModes = bitcoinCurrencies
  .flatMap(currency => getDerivationModesForCurrency(currency).map(mode => ({ currency, mode })))
  .concat(
    bitcoinCurrencies
      .filter(currency => currency.id === "bitcoin_cash")
      .map(currency => ({ currency, mode: CASHADDR })),
  )
  .map(({ currency, mode }) => ({ currency, mode, currencyId: currency.id }));

describe("wallet-btc derivation mode of a bitcoin account path", () => {
  it("covers the forks and every mode they offer", () => {
    const modes = new Set(currencyModes.map(({ mode }) => mode));
    expect(modes).toEqual(
      new Set(["", "unsplit", "segwit", "segwit_unsplit", "native_segwit", "taproot", "cashaddr"]),
    );
  });

  it.each(currencyModes)(
    "matches the mode on the sync path of $currencyId in mode $mode",
    ({ currency, mode }) => {
      const syncPath = getSeedIdentifierDerivation(currency, mode);

      expect(derivationModeFromPath(syncPath)).toBe(walletDerivationModeOfMode(mode));
    },
  );

  it.each(currencyModes)(
    "matches the mode on the scanned path of $currencyId in mode $mode",
    ({ currency, mode }) => {
      const scannedPath = runDerivationScheme(
        getDerivationScheme({ derivationMode: mode, currency }),
        currency,
        { account: 3 },
      );

      expect(derivationModeFromPath(scannedPath)).toBe(walletDerivationModeOfMode(mode));
    },
  );
});
