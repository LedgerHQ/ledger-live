import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { TezosCurves } from "@ledgerhq/hw-app-tezos";
import type { DerivationMode } from "@ledgerhq/types-live";
import {
  getDerivationModeStartsAt,
  getDerivationModesForCurrency,
  getDerivationScheme,
  getSeedIdentifierDerivation,
  runAccountDerivationScheme,
  runDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import { curveForDerivationMode, getTezosCurve } from "./curve";

const tezos = getCryptoCurrencyById("tezos");
const modes = getDerivationModesForCurrency(tezos);
const modesWithDefault: DerivationMode[] = [...modes, ""];

const accountIndexesOf = (derivationMode: DerivationMode) => {
  const startsAt = getDerivationModeStartsAt(derivationMode);
  return Array.from({ length: 12 }, (_, i) => startsAt + i);
};

const accountPaths = modes.flatMap(derivationMode =>
  accountIndexesOf(derivationMode).map(account => ({
    derivationMode,
    path: runAccountDerivationScheme(
      getDerivationScheme({ derivationMode, currency: tezos }),
      tezos,
      { account },
    ),
  })),
);

const freshAddressPaths = modesWithDefault.flatMap(derivationMode =>
  accountIndexesOf(derivationMode).map(account => ({
    derivationMode,
    path: runDerivationScheme(getDerivationScheme({ derivationMode, currency: tezos }), tezos, {
      account,
    }),
  })),
);

describe("getTezosCurve", () => {
  it("covers every Tezos derivation mode", () => {
    expect([...modes].sort()).toEqual(
      ["galleonL", "tezbox", "tezboxL", "tezosSecp256k1", "tezosbip44h"].sort(),
    );
  });

  it.each(accountPaths)(
    "infers the $derivationMode curve from the account path $path without the mode",
    ({ derivationMode, path }) => {
      expect(getTezosCurve(path)).toBe(getTezosCurve(path, derivationMode));
      expect(getTezosCurve(path)).toBe(curveForDerivationMode(derivationMode));
    },
  );

  it.each(freshAddressPaths)(
    "infers the $derivationMode curve from the signing path $path without the mode",
    ({ derivationMode, path }) => {
      expect(getTezosCurve(path)).toBe(getTezosCurve(path, derivationMode));
      expect(getTezosCurve(path)).toBe(curveForDerivationMode(derivationMode));
    },
  );

  it.each(modes)("keeps the %s curve on the shared seed identifier path", derivationMode => {
    const seedPath = getSeedIdentifierDerivation(tezos, derivationMode);
    expect(getTezosCurve(seedPath, derivationMode)).toBe(curveForDerivationMode(derivationMode));
  });

  it("uses ed25519 for an empty mode even on a tz2 account path", () => {
    expect(getTezosCurve("44'/1729'/0'", "")).toBe(TezosCurves.ED25519);
  });

  it.each(["44'/1729'/3'", "m/44'/1729'/3'"])(
    "uses secp256k1 for the tz2 account path %s",
    path => {
      expect(getTezosCurve(path)).toBe(TezosCurves.SECP256K1);
    },
  );

  it.each(["44'/1729'/3'/0'", "44'/1729'/0'/0'/3'", "44'/1729'/3", "44'/1/3'", "44h/1729h/3h"])(
    "uses ed25519 for the path %s",
    path => {
      expect(getTezosCurve(path)).toBe(TezosCurves.ED25519);
    },
  );
});
