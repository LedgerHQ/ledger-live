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

const currencyModes = listCryptoCurrencies(true)
  .filter(currency => currency.id.startsWith("zcash"))
  .flatMap(currency =>
    getDerivationModesForCurrency(currency).map(mode => ({
      currency,
      mode,
      currencyId: currency.id,
    })),
  );

describe("wallet-btc derivation mode of a zcash account path", () => {
  it("covers zcash", () => {
    expect(currencyModes.map(({ currencyId }) => currencyId)).toContain("zcash");
  });

  it.each(currencyModes)(
    "matches the mode on the sync and scanned paths of $currencyId in mode $mode",
    ({ currency, mode }) => {
      const syncPath = getSeedIdentifierDerivation(currency, mode);
      const scannedPath = runDerivationScheme(
        getDerivationScheme({ derivationMode: mode, currency }),
        currency,
        { account: 3 },
      );

      expect(derivationModeFromPath(syncPath)).toBe(walletDerivationModeOfMode(mode));
      expect(derivationModeFromPath(scannedPath)).toBe(walletDerivationModeOfMode(mode));
    },
  );
});
