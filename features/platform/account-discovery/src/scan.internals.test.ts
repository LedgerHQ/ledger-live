import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { offersNewAccount, scanOf } from "./scan.internals";

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");

describe("scanOf", () => {
  it("bounds a mode: a single account, a later start, a skipped first index, a wider gap", () => {
    expect(scanOf(ethereum, "").stopAt).toBe(255);
    expect(scanOf(getCryptoCurrencyById("solana"), "solanaMain").stopAt).toBe(1);
    expect(scanOf(getCryptoCurrencyById("tezos"), "galleonL").startsAt).toBe(1);
    expect(scanOf(ethereum, "ethMM").supportsIndex(0)).toBe(false);
    expect(scanOf(ethereum, "", { keychainObservableRange: 3 }).mandatoryEmptyAccountSkip).toBe(3);
  });
});

describe("offersNewAccount", () => {
  it("offers a new account in the standard mode, not in a legacy one unless asked", () => {
    expect(offersNewAccount(ethereum, "")).toBe(true);
    expect(offersNewAccount(ethereum, "ethM")).toBe(false);
    expect(offersNewAccount(bitcoin, "taproot")).toBe(true);
  });
});
