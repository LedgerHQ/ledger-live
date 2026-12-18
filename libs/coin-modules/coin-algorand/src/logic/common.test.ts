import { ALGORAND_MIN_ACCOUNT_BALANCE, computeMinimumBalance, isAsaAsset } from "./common";

describe("ALGORAND_MIN_ACCOUNT_BALANCE", () => {
  it("should be 100000 microAlgos (0.1 ALGO)", () => {
    expect(ALGORAND_MIN_ACCOUNT_BALANCE).toBe(100000n);
  });
});

describe("computeMinimumBalance", () => {
  it("should return base balance for account with no assets", () => {
    const result = computeMinimumBalance(0);
    expect(result).toBe(100000n); // 0.1 ALGO
  });

  it("should add 0.1 ALGO per asset", () => {
    expect(computeMinimumBalance(1)).toBe(200000n); // 0.2 ALGO
    expect(computeMinimumBalance(2)).toBe(300000n); // 0.3 ALGO
    expect(computeMinimumBalance(5)).toBe(600000n); // 0.6 ALGO
    expect(computeMinimumBalance(10)).toBe(1100000n); // 1.1 ALGO
  });

  it("should add extra 0.1 ALGO when opting in", () => {
    expect(computeMinimumBalance(0, true)).toBe(200000n);
    expect(computeMinimumBalance(1, true)).toBe(300000n);
    expect(computeMinimumBalance(5, true)).toBe(700000n);
  });

  it("should not add extra when isOptingIn is false", () => {
    expect(computeMinimumBalance(3, false)).toBe(400000n);
  });
});

describe("isAsaAsset", () => {
  it("classifies by the asset reference, whatever the asset type", () => {
    expect(isAsaAsset({ type: "token", assetReference: "1" })).toBe(true);
    expect(isAsaAsset({ type: "asa", assetReference: "1" })).toBe(true);
    expect(isAsaAsset({ type: "native" })).toBe(false);
    expect(isAsaAsset({ type: "token", assetReference: "" })).toBe(false);
  });
});
