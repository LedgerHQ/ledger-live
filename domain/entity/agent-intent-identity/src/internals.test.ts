import { isPlainObject } from "./internals";

describe("isPlainObject", () => {
  it("should be true for an object", () => {
    expect(isPlainObject({ production: {} })).toBe(true);
  });

  it.each([null, [], "x", 5, undefined])("should be false for %p", value => {
    expect(isPlainObject(value)).toBe(false);
  });
});
