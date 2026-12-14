import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { DerivationPath } from "@domain/entity-derivation-path";
import { AccountCandidateSchema } from "./candidate";
import { candidateOf } from "./testing";

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");

describe("candidateOf", () => {
  it("gives a candidate its network and both paths", () => {
    expect(candidateOf(bitcoin, "native_segwit", 2)).toMatchObject({
      legacyDerivationMode: "native_segwit",
      index: 2,
      accountPath: "m/84h/0h/2h",
      addressPath: "m/84h/0h/2h/0/0",
    });
  });

  it("keeps the account path and the address path apart", () => {
    const { accountPath, addressPath } = candidateOf(ethereum, "", 0);
    // @ts-expect-error an address path is no account path
    const misplaced: typeof accountPath = addressPath;
    expect(misplaced).toBe("m/44h/60h/0h/0/0");
  });

  it("fits a candidate path where a descriptor path goes", () => {
    const path: DerivationPath = candidateOf(ethereum, "", 0).addressPath;
    expect(path).toBe("m/44h/60h/0h/0/0");
  });
});

describe("AccountCandidateSchema", () => {
  it("accepts every candidate of a scan and rejects an unknown mode", () => {
    const candidate = candidateOf(bitcoin, "taproot", 0);
    expect(AccountCandidateSchema.parse(candidate)).toEqual(candidate);
    expect(
      AccountCandidateSchema.safeParse({ ...candidate, legacyDerivationMode: "nope" }).success,
    ).toBe(false);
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
