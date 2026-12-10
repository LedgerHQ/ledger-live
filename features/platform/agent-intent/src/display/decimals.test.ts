import { baseUnitsToDecimal, formatBaseUnits, formatDecimal } from "./decimals";

describe("baseUnitsToDecimal", () => {
  it("should convert smallest units to a plain decimal, without grouping", () => {
    expect(baseUnitsToDecimal("1234500000000000000000", 18)).toBe("1234.500000000000000000");
  });

  it("should reject an amount that is not an integer", () => {
    expect(baseUnitsToDecimal("1.5", 18)).toBeUndefined();
  });
});

describe("formatBaseUnits", () => {
  it("should convert smallest units to a grouped decimal", () => {
    expect(formatBaseUnits("1234500000000000000000", 18)).toBe("1,234.5");
  });

  it("should keep a fraction smaller than one unit", () => {
    expect(formatBaseUnits("1000000", 9)).toBe("0.001");
  });

  it("should drop the fraction of a whole amount", () => {
    expect(formatBaseUnits("30000000000", 9)).toBe("30");
  });

  it("should not touch the digits of an amount without decimals", () => {
    expect(formatBaseUnits("1250000", 0)).toBe("1,250,000");
  });

  it("should reject an amount that is not an integer", () => {
    expect(formatBaseUnits("1.5", 18)).toBeUndefined();
  });

  it("should cut the fraction down to the digits asked for, without rounding up", () => {
    expect(formatBaseUnits("1234567899999999999", 18, 8)).toBe("1.23456789");
  });

  it("should show a whole amount when every kept digit is zero", () => {
    expect(formatBaseUnits("2000000001", 9, 8)).toBe("2");
  });

  it("should keep only the whole part when no fraction digit is asked for", () => {
    expect(formatBaseUnits("1500000000000000000", 18, 0)).toBe("1");
  });
});

describe("formatDecimal", () => {
  it("should group thousands and trim trailing zeros", () => {
    expect(formatDecimal("1643.310")).toBe("1,643.31");
  });

  it.each([
    ["1", "1"],
    ["12", "12"],
    ["123", "123"],
    ["1234", "1,234"],
    ["12345", "12,345"],
    ["123456", "123,456"],
    ["1234567.000", "1,234,567"],
  ])("should group %s as %s", (value, grouped) => {
    expect(formatDecimal(value)).toBe(grouped);
  });

  it("should format a very long amount", () => {
    expect(formatDecimal(`${"9".repeat(99_999)}.${"0".repeat(100_000)}1`)).toMatch(
      /^999,999,.*,999\.0+1$/,
    );
  });

  it("should reject a value that is not a plain decimal", () => {
    expect(formatDecimal("1e3")).toBeUndefined();
  });
});
