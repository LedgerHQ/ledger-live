import {
  adjustedAggregatorGasLimit,
  adjustedDexGasLimit,
  DEFAULT_DEX_GAS_LIMIT,
  usableGasLimit,
} from "./swapGas";

describe("usableGasLimit", () => {
  it.each([
    ["470843", 470_843],
    [21_000, 21_000],
  ])("should read %p as %p", (value, gasLimit) => {
    expect(usableGasLimit(value)).toBe(gasLimit);
  });

  it.each([undefined, "0", "-5", "abc", "1.5", 0])("should read no gas limit from %p", value => {
    expect(usableGasLimit(value)).toBeUndefined();
  });
});

describe("adjustedDexGasLimit", () => {
  it("should add half of the provider's estimate, rounded up", () => {
    expect(adjustedDexGasLimit(195_046)).toBe(292_569);
  });

  it.each([undefined, 0, -1, 1.5])(
    "should fall back to the default without a usable estimate (%p)",
    estimate => {
      expect(adjustedDexGasLimit(estimate)).toBe(DEFAULT_DEX_GAS_LIMIT);
    },
  );
});

describe("adjustedAggregatorGasLimit", () => {
  it("should add 30% of the quote's estimate, rounded up", () => {
    expect(adjustedAggregatorGasLimit(470_843)).toBe(612_096);
  });

  it("should not round an exact product up a whole unit", () => {
    expect(adjustedAggregatorGasLimit(10)).toBe(13);
  });
});
