import { TezosCurves } from "@ledgerhq/hw-app-tezos";
import {
  getDerivationModesForCurrency,
  getDerivationScheme,
  getSeedIdentifierDerivation,
  runAccountDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { curveForPath, curveFromAccountPath, requestedCurve } from "./curve";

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

    it.each(Array.from({ length: 12 }, (_, i) => i))(
      "account %i, inferred from the path",
      account => {
        const path = runAccountDerivationScheme(scheme, tezos, { account });
        expect(curveForPath(path)).toBe(expected);
        expect(curveFromAccountPath(path)).toBe(
          expected === TezosCurves.SECP256K1 ? "secp256k1" : "ed25519",
        );
      },
    );

    it("seed probe keeps the curve of its account paths when passed explicitly", () => {
      const seedPath = getSeedIdentifierDerivation(tezos, mode);
      const accountPath = runAccountDerivationScheme(scheme, tezos, { account: 0 });
      expect(curveForPath(seedPath, curveFromAccountPath(accountPath))).toBe(expected);
      expect(curveForPath(seedPath, requestedCurve({ derivationMode: mode }))).toBe(expected);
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
    expect(curveForPath("44'/60'/0'")).toBe(TezosCurves.ED25519);
  });

  it("an explicit curve wins over the path", () => {
    expect(curveForPath("44'/1729'/0'", "ed25519")).toBe(TezosCurves.ED25519);
    expect(curveForPath("44'/1729'/0'/0'", "secp256k1")).toBe(TezosCurves.SECP256K1);
  });

  it("an explicit curve wins over the legacy mode", () => {
    expect(requestedCurve({ curve: "ed25519", derivationMode: "tezosSecp256k1" })).toBe("ed25519");
  });

  it("leaves the curve to the path when no mode is passed", () => {
    expect(requestedCurve({})).toBeUndefined();
  });
});
