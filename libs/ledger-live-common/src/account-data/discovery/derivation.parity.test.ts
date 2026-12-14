import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  derivationFromPath,
  derivationModesOf,
  LegacyDerivationModeSchema,
  modeSpecOf,
  pathsOf,
} from "@domain/entity-derivation-mode";
import {
  candidateOf,
  offersNewAccount,
  scanOf,
} from "@features/platform-account-discovery/testing";
import {
  derivationModeSupportsIndex,
  getAllDerivationModes,
  getDerivationModesForCurrency,
  getDerivationModeStartsAt,
  getDerivationScheme,
  getMandatoryEmptyAccountSkip,
  getTagDerivationMode,
  isIterableDerivationMode,
  runAccountDerivationScheme,
  runDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import { shouldShowNewAccount } from "@ledgerhq/ledger-wallet-framework/account/support";
import { listSupportedCurrencies } from "../../currencies";
import { legacyScanRules } from "./legacyScanRules";

const scanEnv = { KEYCHAIN_OBSERVABLE_RANGE: 0, SHOW_LEGACY_NEW_ACCOUNT: false };
jest.mock("@ledgerhq/ledger-wallet-framework/scanRules", () => ({
  getKeychainObservableRange: () => scanEnv.KEYCHAIN_OBSERVABLE_RANGE,
  showsLegacyNewAccount: () => scanEnv.SHOW_LEGACY_NEW_ACCOUNT,
}));

const currencies = listSupportedCurrencies();
const legacyPath = (scheme: string) => `m/${scheme}`.replaceAll("'", "h");
/** The legacy account path keeps a hardened address placeholder (Polkadot `…/0'/_'`): not a path. */
const withoutPlaceholders = (path: string) => path.replace(/(\/_'?)+$/, "");

/** `@domain/entity-derivation-mode` mirrors what a scan reads of `derivation.ts`: see domain/entity/derivation-mode/README.md. */
describe("@domain/entity-derivation-mode against ledger-wallet-framework/derivation", () => {
  it("has the same modes", () => {
    const modes = getAllDerivationModes();
    expect(modes.length).toBeGreaterThan(40);
    expect(modes.filter(mode => !LegacyDerivationModeSchema.safeParse(mode).success)).toEqual([]);
  });

  it("covers some currencies", () => {
    expect(currencies.length).toBeGreaterThan(50);
  });

  it.each(currencies.map(currency => [currency.id, currency] as const))(
    "%s: same modes, gap limits, bounds, paths and tags",
    (id, legacyCurrency) => {
      const currency = getCryptoCurrencyById(id);
      const modes = getDerivationModesForCurrency(legacyCurrency);
      expect(derivationModesOf(currency)).toEqual(modes);
      for (const mode of modes) {
        const spec = modeSpecOf(currency, mode);
        const scan = scanOf(currency, mode);
        expect([mode, scan.mandatoryEmptyAccountSkip]).toEqual([
          mode,
          getMandatoryEmptyAccountSkip(mode, legacyCurrency),
        ]);
        expect([mode, spec.startsAt]).toEqual([mode, getDerivationModeStartsAt(mode)]);
        expect([mode, spec.isIterable]).toEqual([mode, isIterableDerivationMode(mode)]);
        expect([mode, scan.stopAt]).toEqual([mode, isIterableDerivationMode(mode) ? 255 : 1]);
        expect([mode, [0, 1].map(spec.supportsIndex)]).toEqual([
          mode,
          [0, 1].map(index => derivationModeSupportsIndex(mode, index)),
        ]);
        const scheme = getDerivationScheme({ derivationMode: mode, currency: legacyCurrency });
        for (const index of [scan.startsAt, scan.startsAt + 1]) {
          const candidate = candidateOf(currency, mode, index);
          expect([mode, candidate.addressPath]).toEqual([
            mode,
            legacyPath(runDerivationScheme(scheme, legacyCurrency, { account: index })),
          ]);
          expect([mode, candidate.accountPath]).toEqual([
            mode,
            legacyPath(
              withoutPlaceholders(
                runAccountDerivationScheme(scheme, legacyCurrency, { account: index }),
              ),
            ),
          ]);
          expect([mode, pathsOf(currency, mode, index)]).toEqual([
            mode,
            { accountPath: candidate.accountPath, addressPath: candidate.addressPath },
          ]);
        }
        expect([mode, offersNewAccount(currency, mode)]).toEqual([
          mode,
          shouldShowNewAccount(legacyCurrency, mode),
        ]);
      }
    },
  );

  it.each(currencies.map(currency => [currency.id, currency] as const))(
    "%s: same derivation tag as getTagDerivationMode",
    (id, legacyCurrency) => {
      const currency = getCryptoCurrencyById(id);
      for (const mode of getDerivationModesForCurrency(legacyCurrency)) {
        const spec = modeSpecOf(currency, mode);
        const index = [spec.startsAt, spec.startsAt + 1].find(spec.supportsIndex) ?? 0;
        const { addressPath } = pathsOf(currency, mode, index);
        expect([mode, derivationFromPath(currency, addressPath)?.tag]).toEqual([
          mode,
          getTagDerivationMode(legacyCurrency, mode) ?? null,
        ]);
      }
    },
  );

  describe.each([
    { KEYCHAIN_OBSERVABLE_RANGE: 20, SHOW_LEGACY_NEW_ACCOUNT: true },
    { KEYCHAIN_OBSERVABLE_RANGE: 0, SHOW_LEGACY_NEW_ACCOUNT: false },
  ])("with the env scan rules %o", env => {
    beforeAll(() => Object.assign(scanEnv, env));
    afterAll(() =>
      Object.assign(scanEnv, { KEYCHAIN_OBSERVABLE_RANGE: 0, SHOW_LEGACY_NEW_ACCOUNT: false }),
    );

    it.each(currencies.map(currency => [currency.id, currency] as const))(
      "%s: same gap limits and new accounts",
      (id, legacyCurrency) => {
        const currency = getCryptoCurrencyById(id);
        const rules = legacyScanRules();
        for (const mode of getDerivationModesForCurrency(legacyCurrency)) {
          expect([mode, scanOf(currency, mode, rules).mandatoryEmptyAccountSkip]).toEqual([
            mode,
            getMandatoryEmptyAccountSkip(mode, legacyCurrency),
          ]);
          expect([mode, offersNewAccount(currency, mode, rules)]).toEqual([
            mode,
            shouldShowNewAccount(legacyCurrency, mode),
          ]);
        }
      },
    );
  });
});
