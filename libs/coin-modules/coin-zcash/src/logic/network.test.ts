import { zcashDefaults } from "../config";
import {
  nu8ActivationHeightOf,
  ZCASH_TESTNET_NU8_ACTIVATION_HEIGHT,
  zcashNetworkOf,
} from "./network";

describe("zcashNetworkOf", () => {
  it.each([
    ["zcash", "mainnet"],
    ["zcash_testnet", "testnet"],
    ["zcash_regtest", "mainnet"],
  ])("maps %s to %s", (currencyId, expected) => {
    expect(zcashNetworkOf(currencyId)).toBe(expected);
  });
});

describe("nu8ActivationHeightOf", () => {
  it("returns the height the coin config sets", () => {
    expect(nu8ActivationHeightOf({ activationHeight: 3_700_000 })).toBe(3_700_000);
  });

  it.each([
    ["an absent setting", undefined],
    ["a null setting", null],
    ["a null height", { activationHeight: null }],
    ["a zero height", { activationHeight: 0 }],
    ["a negative height", { activationHeight: -1 }],
    ["a fractional height", { activationHeight: 3_700_000.5 }],
    ["a string height", { activationHeight: "3700000" as unknown as number }],
    ["an infinite height", { activationHeight: Infinity }],
  ])("returns no height for %s", (_label, nu8) => {
    expect(nu8ActivationHeightOf(nu8)).toBeUndefined();
  });

  it("schedules NU8 on testnet only by default", () => {
    expect(nu8ActivationHeightOf(zcashDefaults.zcash_testnet.nu8)).toBe(
      ZCASH_TESTNET_NU8_ACTIVATION_HEIGHT,
    );
    expect("nu8" in zcashDefaults.zcash).toBe(false);
  });
});
