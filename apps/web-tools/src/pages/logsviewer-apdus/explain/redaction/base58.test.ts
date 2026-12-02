import { decodeBase58 } from "./base58";
import { encodeBase58, hex, patternBytes } from "../../fixtures/redaction";

describe("decodeBase58", () => {
  it("should decode the known vector for 'Hello World!'", () => {
    const decoded = decodeBase58("2NEpo7TZRRrLZSi2U") as Uint8Array;
    expect(String.fromCharCode(...decoded)).toBe("Hello World!");
  });

  it("should keep one zero byte per leading '1'", () => {
    expect(hex(decodeBase58("11") as Uint8Array)).toBe("0000");
    expect(hex(decodeBase58("12") as Uint8Array)).toBe("0001");
  });

  it("should round-trip 32 bytes encoded by the fixture encoder", () => {
    const bytes = Uint8Array.from([0, 0, ...patternBytes(30, 7)]);
    expect(hex(decodeBase58(encodeBase58(bytes)) as Uint8Array)).toBe(hex(bytes));
  });

  it.each(["", "0OIl", "abc+"])("should reject %j", text => {
    expect(decodeBase58(text)).toBeNull();
  });
});
