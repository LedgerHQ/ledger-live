import { parseNumber } from "../parseNumber";

describe("parseNumber", () => {
  it.each([
    [30, 30],
    ["30", 30],
    ["0", 0],
    ["30abc", 30],
    ["1.5", 1],
  ])("reads %p as %p", (value, expected) => {
    expect(parseNumber(value)).toBe(expected);
  });

  it.each([undefined, null, "", "abc", 1.5, true])("ignores %p", value => {
    expect(parseNumber(value)).toBeUndefined();
  });
});
