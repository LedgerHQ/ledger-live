import {
  byteIntLeaf,
  isBoundedInt,
  isErrorCode,
  isHwVersion,
  isPromptSafeLiteral,
  isVersion,
  optionalUint32Leaf,
  uint32Leaf,
} from "./validators";

describe("isVersion", () => {
  it.each(["1", "1.13", "1.13.0", "255.255.255"])("should accept %j", value => {
    expect(isVersion(value)).toBe(true);
  });

  it.each(["", "1.2.3.4", "1.2.3-osu", "1000.0", "v1.2", "1..2"])("should reject %j", value => {
    expect(isVersion(value)).toBe(false);
  });
});

describe("isHwVersion", () => {
  it("should accept 2 to 8 hex digits", () => {
    expect(isHwVersion("00")).toBe(true);
    expect(isHwVersion("0A0B0C0D")).toBe(true);
  });

  it("should reject other shapes", () => {
    expect(isHwVersion("0")).toBe(false);
    expect(isHwVersion("0A0B0C0D0")).toBe(false);
    expect(isHwVersion("zz")).toBe(false);
  });
});

describe("isErrorCode", () => {
  it("should accept exactly four hex digits", () => {
    expect(isErrorCode("6985")).toBe(true);
    expect(isErrorCode("6a8")).toBe(false);
    expect(isErrorCode("6985a")).toBe(false);
  });
});

describe("isPromptSafeLiteral", () => {
  it("should accept printable ASCII up to 80 characters", () => {
    expect(isPromptSafeLiteral("Condition of use not satisfied (denied by the user?)")).toBe(true);
    expect(isPromptSafeLiteral("a".repeat(80))).toBe(true);
  });

  it.each([
    ["an empty string", ""],
    ["a string over 80 characters", "a".repeat(81)],
    ["markup", "</selection>"],
    ["an ampersand", "a & b"],
    ["non-ASCII", "café"],
    ["a control character", "a\tb"],
    ["a newline", "a\nb"],
  ])("should reject %s", (_, value) => {
    expect(isPromptSafeLiteral(value)).toBe(false);
  });
});

describe("isBoundedInt", () => {
  it("should accept an integer inside the bounds", () => {
    expect(isBoundedInt(5, 1, 9)).toBe(true);
  });

  it.each([[0], [10], [1.5], ["5"], [Number.NaN]])("should reject %j", value => {
    expect(isBoundedInt(value, 1, 9)).toBe(false);
  });
});

describe("zod leaves", () => {
  it("should bound uint32 values", () => {
    expect(uint32Leaf.safeParse(0xffffffff).success).toBe(true);
    expect(uint32Leaf.safeParse(0x100000000).success).toBe(false);
    expect(uint32Leaf.safeParse(-1).success).toBe(false);
  });

  it("should accept a missing optional uint32", () => {
    expect(optionalUint32Leaf.safeParse(undefined).success).toBe(true);
    expect(optionalUint32Leaf.safeParse(null).success).toBe(true);
  });

  it("should bound byte integers", () => {
    expect(byteIntLeaf.safeParse(255).success).toBe(true);
    expect(byteIntLeaf.safeParse(256).success).toBe(false);
  });
});
