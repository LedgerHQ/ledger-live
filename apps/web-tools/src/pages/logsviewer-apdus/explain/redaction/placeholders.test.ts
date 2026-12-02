import {
  crockfordTag,
  formatBlocked,
  formatLevelPlaceholder,
  formatValuePlaceholder,
  placeholderPattern,
} from "./placeholders";

describe("crockfordTag", () => {
  it("should encode the first 40 bits as 8 Crockford base32 characters", () => {
    expect(crockfordTag(Uint8Array.from([0, 0, 0, 0, 0, 0xff]))).toBe("00000000");
    expect(crockfordTag(Uint8Array.from([0xff, 0xff, 0xff, 0xff, 0xff]))).toBe("ZZZZZZZZ");
    expect(crockfordTag(Uint8Array.from([0x08, 0x42, 0x10, 0x84, 0x21]))).toBe("11111111");
  });

  it("should never use I, L, O or U", () => {
    const tags = Array.from({ length: 64 }, (_, index) =>
      crockfordTag(Uint8Array.from([index * 4, index * 3, index * 7, index * 11, index * 13])),
    );
    expect(tags.join("")).not.toMatch(/[ILOU]/);
  });
});

describe("placeholder formats", () => {
  it("should format value placeholders with bytes or chars", () => {
    expect(formatValuePlaceholder("Address", "7QK2MZ4H", "bytes", 20)).toBe(
      "[Address#7QK2MZ4H:REDACTED bytes=20]",
    );
    expect(formatValuePlaceholder("AppName", "7QK2MZ4H", "text", 5)).toBe(
      "[AppName#7QK2MZ4H:REDACTED chars=5]",
    );
  });

  it("should format level and blocked placeholders", () => {
    expect(formatLevelPlaceholder("Acct", "C4V9T1RA")).toBe("[Acct#C4V9T1RA]");
    expect(formatBlocked("Contacts")).toBe("[BLOCKED:Contacts]");
  });

  it("should match every placeholder it formats and nothing else", () => {
    const text = [
      formatValuePlaceholder("TxData", "ABCDEFGH", "bytes", 1234567),
      formatLevelPlaceholder("Lvl10", "ABCDEFGH"),
      formatLevelPlaceholder("Lvl6", "ABCDEFGH"),
      formatBlocked("Dashboard"),
      "[Address#ABCDEFGI:REDACTED bytes=20]",
      "[Lvl11#ABCDEFGH]",
      "[BLOCKED:X]",
    ].join(" ");
    expect(text.match(placeholderPattern())).toEqual([
      "[TxData#ABCDEFGH:REDACTED bytes=1234567]",
      "[Lvl10#ABCDEFGH]",
      "[Lvl6#ABCDEFGH]",
      "[BLOCKED:Dashboard]",
    ]);
  });

  it("should return a fresh pattern each time", () => {
    expect(placeholderPattern()).not.toBe(placeholderPattern());
  });
});
