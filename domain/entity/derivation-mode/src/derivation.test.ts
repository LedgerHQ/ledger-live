import { CRYPTO_CURRENCIES_REGISTRY, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { DerivationPathSchema } from "@domain/entity-derivation-path";
import { derivationFromPath, derivationModesOf, modeSpecOf, pathsOf } from "./derivation";

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");
const path = (value: string) => DerivationPathSchema.parse(value);
const tagOf = (currencyId: string, value: string) =>
  derivationFromPath(getCryptoCurrencyById(currencyId), path(value))?.tag;

describe("derivationModesOf", () => {
  it("lists the modes of a currency in scan order, the standard one last", () => {
    expect(derivationModesOf(ethereum)).toEqual(["ethM", "ethMM", ""]);
    expect(derivationModesOf(bitcoin)).toEqual(["native_segwit", "taproot", "segwit", ""]);
  });
});

describe("modeSpecOf", () => {
  it("bounds a mode: a single account, a later start, a skipped first index, a wider gap", () => {
    expect(modeSpecOf(ethereum, "").isIterable).toBe(true);
    expect(modeSpecOf(getCryptoCurrencyById("solana"), "solanaMain").isIterable).toBe(false);
    expect(modeSpecOf(getCryptoCurrencyById("tezos"), "galleonL").startsAt).toBe(1);
    expect(modeSpecOf(ethereum, "ethMM").supportsIndex(0)).toBe(false);
    expect(modeSpecOf(ethereum, "ethM").gapLimit).toBe(10);
    expect(modeSpecOf(getCryptoCurrencyById("hypercore"), "").gapLimit).toBe(10);
  });
});

describe("pathsOf", () => {
  it("gives the account path and the path of its first address", () => {
    expect(pathsOf(bitcoin, "native_segwit", 2)).toEqual({
      accountPath: "m/84h/0h/2h",
      addressPath: "m/84h/0h/2h/0/0",
    });
  });
});

describe("derivationFromPath", () => {
  it("matches bitcoin UTXO account paths and full address paths", () => {
    expect(tagOf("bitcoin", "m/84h/0h/0h")).toBe("native segwit");
    expect(tagOf("bitcoin", "m/84h/0h/2h/0/0")).toBe("native segwit");
    expect(tagOf("bitcoin", "m/86h/0h/0h")).toBe("taproot");
    expect(tagOf("bitcoin", "m/49h/0h/1h")).toBe("segwit");
    expect(tagOf("bitcoin", "m/44h/0h/0h")).toBe("legacy");
  });

  it("respects skipFirst and startsAt when modes overlap", () => {
    expect(tagOf("ethereum", "m/44h/60h/0h/0/0")).toBeNull();
    expect(tagOf("ethereum", "m/44h/60h/0h/0/1")).toBe("metamask");
    expect(tagOf("ethereum", "m/44h/60h/1h/0/0")).toBeNull();
    expect(tagOf("ethereum", "m/44h/60h/0h/0")).toBe("legacy");

    expect(tagOf("tezos", "m/44h/1729h/0h/0h/0h")).toBe("galleon");
    expect(tagOf("tezos", "m/44h/1729h/0h/0h/1h")).toBe("legacy");
    expect(tagOf("tezos", "m/44h/1729h/0h/0h")).toBeNull();
    expect(tagOf("tezos", "m/44h/1729h/0h/1h")).toBe("legacy");

    expect(tagOf("filecoin", "m/44h/461h/0h/0/0")).toBe("third-party");
    expect(tagOf("filecoin", "m/44h/461h/1h/0/0")).toBe("bip44");
  });

  it("distinguishes shared paths by currency", () => {
    expect(tagOf("celo", "m/44h/60h/0h/0/1")).toBe("Metamask");
    expect(tagOf("ethereum", "m/44h/60h/0h/0/1")).toBe("metamask");
    expect(tagOf("bitcoin_cash", "m/44h/0h/0h")).toBe("unsplit");
  });

  it("matches non-iterable modes", () => {
    expect(tagOf("solana", "m/44h/501h")).toBeNull();
    expect(tagOf("solana", "m/44h/501h/0h")).toBeNull();
    expect(tagOf("solana", "m/44h/501h/0h/0h")).toBeNull();
  });

  it("returns a null index when a scheme has no account segment", () => {
    expect(derivationFromPath(getCryptoCurrencyById("solana"), path("m/44h/501h"))).toEqual({
      tag: null,
      index: null,
    });
    expect(derivationFromPath(getCryptoCurrencyById("hedera"), path("m/44/3030"))).toEqual({
      tag: null,
      index: null,
    });
  });

  it("returns null when no mode matches the path", () => {
    expect(derivationFromPath(bitcoin, path("m/84h/1h/0h"))).toBeNull();
    expect(derivationFromPath(bitcoin, path("m/99h/0h/0h"))).toBeNull();
    expect(derivationFromPath(bitcoin, path("m/84h/0h/0h/0"))).toBeNull();
    expect(derivationFromPath(bitcoin, path("m/84/0h/0h"))).toBeNull();
  });

  it("recovers the index of every account path across all currencies", () => {
    for (const currency of Object.values(CRYPTO_CURRENCIES_REGISTRY)) {
      for (const mode of derivationModesOf(currency)) {
        const spec = modeSpecOf(currency, mode);
        const hasAccountSegment =
          pathsOf(currency, mode, 0).addressPath !== pathsOf(currency, mode, 1).addressPath;
        const stopAt = spec.isIterable ? 255 : 1;
        const indices = [spec.startsAt, spec.startsAt + 1].filter(
          index => index < stopAt && spec.supportsIndex(index),
        );
        for (const index of indices) {
          const { accountPath, addressPath } = pathsOf(currency, mode, index);
          const expectedIndex = hasAccountSegment ? index : null;
          expect([currency.id, derivationFromPath(currency, addressPath)?.index]).toEqual([
            currency.id,
            expectedIndex,
          ]);
          expect([currency.id, derivationFromPath(currency, accountPath)?.index]).toEqual([
            currency.id,
            expectedIndex,
          ]);
        }
      }
    }
  });
});
