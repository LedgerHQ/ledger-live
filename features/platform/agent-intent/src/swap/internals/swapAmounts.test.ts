import { decimalToUnits, numberToDecimal } from "./swapAmounts";

describe("decimalToUnits", () => {
  it.each([
    ["0.1", 18, 100_000_000_000_000_000n],
    ["12.000000000000000001", 18, 12_000_000_000_000_000_001n],
    ["2664.5", 6, 2_664_500_000n],
    ["7", 0, 7n],
  ])("should convert %s at %i decimals to %s base units", (amount, decimals, units) => {
    expect(decimalToUnits(amount, decimals)).toBe(units);
  });

  it("should refuse an amount finer than the asset can hold instead of rounding it", () => {
    expect(() => decimalToUnits("0.0000001", 6)).toThrow(RangeError);
  });

  it("should accept trailing zeros beyond the asset's decimals, which change no base unit", () => {
    expect(decimalToUnits("1.0000000", 6)).toBe(1_000_000n);
  });

  it("should still refuse a nonzero digit beyond the asset's decimals behind trailing zeros", () => {
    expect(() => decimalToUnits("1.0000001000", 6)).toThrow(RangeError);
  });

  it.each(["", "1e3", "-1", "01", "1.", ".5", " 1"])(
    "should refuse %j, which is not a plain decimal",
    amount => {
      expect(() => decimalToUnits(amount, 18)).toThrow(TypeError);
    },
  );
});

describe("numberToDecimal", () => {
  it.each([
    [266.4, "266.4"],
    [0, "0"],
    [1e-7, "0.0000001"],
    [1.5e-7, "0.00000015"],
    [1e21, "1000000000000000000000"],
    [1.25e21, "1250000000000000000000"],
  ])("should write %p as %s", (value, text) => {
    expect(numberToDecimal(value)).toBe(text);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])("should refuse %p", value => {
    expect(() => numberToDecimal(value)).toThrow(RangeError);
  });
});
