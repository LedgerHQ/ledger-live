import { parseJsonKeepingLargeIntegers } from "./largeIntegerJson";

describe("parseJsonKeepingLargeIntegers", () => {
  it("should keep an integer past 2^53 as its exact digits", () => {
    expect(parseJsonKeepingLargeIntegers('{"value":12345678901234567}')).toEqual({
      value: "12345678901234567",
    });
  });

  it("should read safe integers, decimals and exponents as numbers", () => {
    expect(parseJsonKeepingLargeIntegers("[195046, -3, 0.5, 1e3, 9007199254740991]")).toEqual([
      195046, -3, 0.5, 1e3, 9007199254740991,
    ]);
  });

  it("should leave digits inside strings untouched, escaped quotes included", () => {
    expect(
      parseJsonKeepingLargeIntegers(
        '{"data":"0x12345678901234567","note":"say \\"99999999999999999\\""}',
      ),
    ).toEqual({ data: "0x12345678901234567", note: 'say "99999999999999999"' });
  });

  it("should keep a large integer nested in arrays and objects", () => {
    expect(
      parseJsonKeepingLargeIntegers('{"swapResponse":{"value":[1,{"wei":100000000000000000000}]}}'),
    ).toEqual({ swapResponse: { value: [1, { wei: "100000000000000000000" }] } });
  });

  it("should reject text that is not JSON", () => {
    expect(() => parseJsonKeepingLargeIntegers("{")).toThrow(SyntaxError);
  });
});
