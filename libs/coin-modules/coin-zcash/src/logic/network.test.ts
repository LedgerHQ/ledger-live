import {
  nu8ActivationHeightOf,
  ZCASH_MAINNET_NU8_ACTIVATION_HEIGHT,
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
  it.each([
    ["zcash", ZCASH_MAINNET_NU8_ACTIVATION_HEIGHT],
    ["zcash_testnet", ZCASH_TESTNET_NU8_ACTIVATION_HEIGHT],
    ["zcash_regtest", undefined],
  ])("returns %s's NU8 activation height", (currencyId, expected) => {
    expect(nu8ActivationHeightOf(currencyId)).toBe(expected);
  });

  it("schedules NU8 at the ZIP 280 heights", () => {
    expect(ZCASH_MAINNET_NU8_ACTIVATION_HEIGHT).toBe(3_685_000);
    expect(ZCASH_TESTNET_NU8_ACTIVATION_HEIGHT).toBe(4_726_000);
  });
});
