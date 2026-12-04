import { DerivationPathSchema, type DerivationPath } from "./derivationPath";
import { CRYPTO_CURRENCIES_REGISTRY, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { AccountCandidateSchema } from "./schema";
import {
  candidateOf,
  derivationFromPath,
  derivationModeFromPath,
  derivationModesOf,
  offersNewAccount,
  scanOf,
} from "./scan";

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");

describe("derivation scan", () => {
  it("lists the modes of a currency in scan order, the standard one last", () => {
    expect(derivationModesOf(ethereum)).toEqual(["ethM", "ethMM", ""]);
    expect(derivationModesOf(bitcoin)).toEqual(["native_segwit", "taproot", "segwit", ""]);
  });

  it("gives a candidate its network and both paths", () => {
    expect(candidateOf(bitcoin, "native_segwit", 2)).toMatchObject({
      derivationMode: "native_segwit",
      index: 2,
      accountPath: "m/84h/0h/2h",
      addressPath: "m/84h/0h/2h/0/0",
    });
  });

  it("bounds a mode: a single account, a later start, a skipped first index, a wider gap", () => {
    expect(scanOf(ethereum, "").stopAt).toBe(255);
    expect(scanOf(getCryptoCurrencyById("solana"), "solanaMain").stopAt).toBe(1);
    expect(scanOf(getCryptoCurrencyById("tezos"), "galleonL").startsAt).toBe(1);
    expect(scanOf(ethereum, "ethMM").supportsIndex(0)).toBe(false);
    expect(scanOf(ethereum, "", { keychainObservableRange: 3 }).mandatoryEmptyAccountSkip).toBe(3);
  });

  it("offers a new account in the standard mode, not in a legacy one unless asked", () => {
    expect(offersNewAccount(ethereum, "")).toBe(true);
    expect(offersNewAccount(ethereum, "ethM")).toBe(false);
    expect(offersNewAccount(bitcoin, "taproot")).toBe(true);
  });
});

describe("AccountCandidateSchema", () => {
  it("accepts every candidate of a scan and rejects an unknown mode", () => {
    const candidate = candidateOf(bitcoin, "taproot", 0);
    expect(AccountCandidateSchema.parse(candidate)).toEqual(candidate);
    expect(AccountCandidateSchema.safeParse({ ...candidate, derivationMode: "nope" }).success).toBe(
      false,
    );
  });

  it("rejects a path that is not BIP32, and spells a hardened segment with h", () => {
    const candidate = candidateOf(bitcoin, "taproot", 0);
    for (const accountPath of ["m/not-a-path", "m/2147483648h"]) {
      expect(AccountCandidateSchema.safeParse({ ...candidate, accountPath }).success).toBe(false);
    }
    expect(AccountCandidateSchema.parse({ ...candidate, accountPath: "m/86'/0'/0'" })).toEqual(
      candidate,
    );
  });
});

describe("AccountCandidate paths", () => {
  it("keeps the account path and the address path apart", () => {
    const { accountPath, addressPath } = candidateOf(ethereum, "", 0);
    // @ts-expect-error an address path is no account path
    const misplaced: typeof accountPath = addressPath;
    expect(misplaced).toBe("m/44h/60h/0h/0/0");
  });
});

describe("AccountCandidate paths as descriptor paths", () => {
  it("fits a candidate path where a descriptor path goes", () => {
    const path: DerivationPath = candidateOf(ethereum, "", 0).addressPath;
    expect(path).toBe("m/44h/60h/0h/0/0");
  });
});

describe("derivationModeFromPath", () => {
  const path = (value: string) => DerivationPathSchema.parse(value);

  it("matches bitcoin UTXO account paths and full address paths", () => {
    expect(derivationModeFromPath(bitcoin, path("m/84h/0h/0h"))).toBe("native_segwit");
    expect(derivationModeFromPath(bitcoin, path("m/84h/0h/2h/0/0"))).toBe("native_segwit");
    expect(derivationModeFromPath(bitcoin, path("m/86h/0h/0h"))).toBe("taproot");
    expect(derivationModeFromPath(bitcoin, path("m/49h/0h/1h"))).toBe("segwit");
    expect(derivationModeFromPath(bitcoin, path("m/44h/0h/0h"))).toBe("");
  });

  it("respects skipFirst and startsAt when modes overlap", () => {
    expect(derivationModeFromPath(ethereum, path("m/44h/60h/0h/0/0"))).toBe("");
    expect(derivationModeFromPath(ethereum, path("m/44h/60h/0h/0/1"))).toBe("ethMM");
    expect(derivationModeFromPath(ethereum, path("m/44h/60h/1h/0/0"))).toBe("");
    expect(derivationModeFromPath(ethereum, path("m/44h/60h/0h/0"))).toBe("ethM");

    const tezos = getCryptoCurrencyById("tezos");
    expect(derivationModeFromPath(tezos, path("m/44h/1729h/0h/0h/0h"))).toBe("tezosbip44h");
    expect(derivationModeFromPath(tezos, path("m/44h/1729h/0h/0h/1h"))).toBe("galleonL");
    expect(derivationModeFromPath(tezos, path("m/44h/1729h/0h/0h"))).toBe("tezbox");
    expect(derivationModeFromPath(tezos, path("m/44h/1729h/0h/1h"))).toBe("tezboxL");

    const filecoin = getCryptoCurrencyById("filecoin");
    expect(derivationModeFromPath(filecoin, path("m/44h/461h/0h/0/0"))).toBe("glif");
    expect(derivationModeFromPath(filecoin, path("m/44h/461h/1h/0/0"))).toBe("filecoinBIP44");
  });

  it("distinguishes shared paths by currency", () => {
    const celo = getCryptoCurrencyById("celo");
    expect(derivationModeFromPath(celo, path("m/44h/60h/0h/0/1"))).toBe("celoMM");
    expect(derivationModeFromPath(ethereum, path("m/44h/60h/0h/0/1"))).toBe("ethMM");

    const bitcoinCash = getCryptoCurrencyById("bitcoin_cash");
    expect(derivationModeFromPath(bitcoinCash, path("m/44h/0h/0h"))).toBe("unsplit");
    expect(derivationModeFromPath(bitcoinCash, path("m/44h/145h/0h"))).toBe("");
  });

  it("matches non-iterable modes", () => {
    const solana = getCryptoCurrencyById("solana");
    expect(derivationModeFromPath(solana, path("m/44h/501h"))).toBe("solanaMain");
    expect(derivationModeFromPath(solana, path("m/44h/501h/0h"))).toBe("solanaSub");
    expect(derivationModeFromPath(solana, path("m/44h/501h/0h/0h"))).toBe("solanaBip44Change");
  });

  it("returns null index when a scheme has no account segment", () => {
    const solana = getCryptoCurrencyById("solana");
    expect(derivationFromPath(solana, path("m/44h/501h"))).toEqual({
      derivationMode: "solanaMain",
      index: null,
    });
    const hedera = getCryptoCurrencyById("hedera");
    expect(derivationFromPath(hedera, path("m/44/3030"))).toEqual({
      derivationMode: "hederaBip44",
      index: null,
    });
  });

  it("returns null when no mode matches the path", () => {
    expect(derivationModeFromPath(bitcoin, path("m/84h/1h/0h"))).toBeNull();
    expect(derivationModeFromPath(bitcoin, path("m/99h/0h/0h"))).toBeNull();
    expect(derivationModeFromPath(bitcoin, path("m/84h/0h/0h/0"))).toBeNull();
    expect(derivationModeFromPath(bitcoin, path("m/84/0h/0h"))).toBeNull();
  });

  it("recovers the mode and index of every candidate across all currencies", () => {
    for (const currency of Object.values(CRYPTO_CURRENCIES_REGISTRY)) {
      for (const mode of derivationModesOf(currency)) {
        const scan = scanOf(currency, mode);
        const hasAccountSegment =
          candidateOf(currency, mode, 0).addressPath !== candidateOf(currency, mode, 1).addressPath;
        const indices = [scan.startsAt, scan.startsAt + 1].filter(
          index => index < scan.stopAt && scan.supportsIndex(index),
        );
        for (const index of indices) {
          const candidate = candidateOf(currency, mode, index);
          const expectedIndex = hasAccountSegment ? index : null;
          expect([
            currency.id,
            derivationFromPath(currency, candidate.addressPath),
            "address",
          ]).toEqual([currency.id, { derivationMode: mode, index: expectedIndex }, "address"]);
          expect([
            currency.id,
            derivationFromPath(currency, candidate.accountPath),
            "account",
          ]).toEqual([currency.id, { derivationMode: mode, index: expectedIndex }, "account"]);
        }
      }
    }
  });
});
