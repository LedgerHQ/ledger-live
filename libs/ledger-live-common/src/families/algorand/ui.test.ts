import { formatMemo } from "./ui";

function syncedOperation(memo: string) {
  return { blockHeight: 42, extra: { memo } };
}

describe("formatMemo", () => {
  it("should decode a base64 note of UTF-8 text", () => {
    expect(formatMemo(syncedOperation("MTIzNDU2NzhjaGVjaw=="))).toBe("12345678check");
  });

  it("should decode a base64 note of multi-byte UTF-8 text", () => {
    expect(formatMemo(syncedOperation("8J+agA=="))).toBe("🚀");
  });

  it("should keep a note that decodes to text but is not canonical base64", () => {
    expect(formatMemo(syncedOperation("aGVsbG8"))).toBe("aGVsbG8");
  });

  it("should keep a base64 note whose bytes are not UTF-8", () => {
    expect(formatMemo(syncedOperation("//4B"))).toBe("//4B");
  });

  it("should keep the plain text memo of a pending operation even when it reads as base64", () => {
    expect(formatMemo({ blockHeight: null, extra: { memo: "aGVsbG8=" } })).toBe("aGVsbG8=");
  });

  it("should return nothing for an operation without a memo", () => {
    expect(formatMemo({ blockHeight: 42, extra: {} })).toBeUndefined();
  });
});
