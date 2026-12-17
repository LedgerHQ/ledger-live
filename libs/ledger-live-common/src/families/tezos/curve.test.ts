import { TezosCurves } from "@ledgerhq/hw-app-tezos";
import {
  getDerivationModesForCurrency,
  getDerivationScheme,
  getSeedIdentifierDerivation,
  runAccountDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { curveForPath } from "./curve";

const tezos = getCryptoCurrencyById("tezos");
const modes = getDerivationModesForCurrency(tezos);

describe("curveForPath", () => {
  it("covers every tezos derivation mode", () => {
    expect(modes.sort()).toEqual(
      ["galleonL", "tezbox", "tezboxL", "tezosSecp256k1", "tezosbip44h"].sort(),
    );
  });

  describe.each(modes)("mode %s", mode => {
    const expected = mode === "tezosSecp256k1" ? TezosCurves.SECP256K1 : TezosCurves.ED25519;
    const scheme = getDerivationScheme({ derivationMode: mode, currency: tezos });

    it.each(Array.from({ length: 12 }, (_, i) => i))("account %i, without mode", account => {
      const path = runAccountDerivationScheme(scheme, tezos, { account });
      expect(curveForPath(path)).toBe(expected);
      expect(curveForPath(path, mode)).toBe(expected);
    });
  });

  it("recognizes tz2 path forms", () => {
    expect(curveForPath("44'/1729'/3'")).toBe(TezosCurves.SECP256K1);
    expect(curveForPath("m/44'/1729'/3'")).toBe(TezosCurves.SECP256K1);
    expect(curveForPath("m/44h/1729h/3h")).toBe(TezosCurves.SECP256K1);
  });

  it("does not match deeper or non-hardened tezos paths", () => {
    expect(curveForPath("44'/1729'/0'/0'")).toBe(TezosCurves.ED25519);
    expect(curveForPath("44'/1729'/0'/0'/0'")).toBe(TezosCurves.ED25519);
    expect(curveForPath("44'/1729'/0")).toBe(TezosCurves.ED25519);
  });

  it("an explicit mode wins over the path", () => {
    expect(curveForPath("44'/1729'/0'", "tezbox")).toBe(TezosCurves.ED25519);
    expect(curveForPath("44'/1729'/0'/0'", "tezosSecp256k1")).toBe(TezosCurves.SECP256K1);
  });

  it.each(modes)("seed path keeps the mode curve for %s", mode => {
    const expected = mode === "tezosSecp256k1" ? TezosCurves.SECP256K1 : TezosCurves.ED25519;
    const seedPath = getSeedIdentifierDerivation(tezos, mode);
    expect(curveForPath(seedPath, mode)).toBe(expected);
  });

  it("infers ed25519 for non-tezos paths without a mode", () => {
    expect(curveForPath("44'/60'/0'")).toBe(TezosCurves.ED25519);
    expect(curveForPath("garbage")).toBe(TezosCurves.ED25519);
  });
});
