import { canonicalBytes, canonicalText, canonicalise, canonicaliseString } from "./canonical";
import {
  base64,
  encodeBase58,
  exportedBytes,
  hex,
  indexMap,
  patternBytes,
} from "../../fixtures/redaction";

const ADDRESS_BYTES = patternBytes(20, 3);
const ADDRESS_HEX = hex(ADDRESS_BYTES);

const bytesOf = (value: unknown): string => {
  const canonical = canonicalise(value);
  return canonical ? `${canonical.domain}:${hex(canonical.bytes)}` : "null";
};

describe("canonicalise", () => {
  it("should give the same bytes for every byte encoding of one value", () => {
    const expected = `bytes:${ADDRESS_HEX}`;
    expect(bytesOf(ADDRESS_BYTES)).toBe(expected);
    expect(bytesOf(Array.from(ADDRESS_BYTES))).toBe(expected);
    expect(bytesOf(indexMap(ADDRESS_BYTES))).toBe(expected);
    expect(bytesOf(exportedBytes(ADDRESS_BYTES))).toBe(expected);
    expect(bytesOf(`0x${ADDRESS_HEX.toUpperCase()}`)).toBe(expected);
    expect(bytesOf(ADDRESS_HEX)).toBe(expected);
    expect(
      bytesOf(encodeBase58(Uint8Array.from([...ADDRESS_BYTES, ...patternBytes(5, 4)]))),
    ).not.toBe("null");
  });

  it("should decode base58 strings between 25 and 111 characters to their bytes", () => {
    const key = patternBytes(32, 11);
    expect(bytesOf(encodeBase58(key))).toBe(`bytes:${hex(key)}`);
  });

  it("should prefer hex over base58 when a string is valid in both", () => {
    expect(bytesOf("1122334455667788")).toBe("bytes:1122334455667788");
  });

  it("should lower-case a bech32 string in the text domain", () => {
    const upper = "BC1QAR0SRRR7XFKVY5L643LYDNW9RE59GTZZWF5MDQ";
    const lower = upper.toLowerCase();
    expect(bytesOf(upper)).toBe(bytesOf(lower));
    expect(canonicaliseString(upper).display).toBe(lower);
    expect(canonicaliseString(upper).domain).toBe("text");
  });

  it("should keep a mixed-case bech32-like string as it is", () => {
    expect(canonicaliseString("Bc1qar0srrr7xfkvy5l643lydnw9re").display).toBe(
      "Bc1qar0srrr7xfkvy5l643lydnw9re",
    );
  });

  it("should put any other string in the text domain", () => {
    expect(canonicaliseString("Alice's Nano")).toEqual(canonicalText("Alice's Nano"));
  });

  it.each([
    ["an empty list", []],
    ["a list with a value over 255", [1, 256]],
    ["a list with a fraction", [1.5]],
    ["a map with a hole", { "0": 1, "2": 3 }],
    ["an empty map", {}],
    ["a map with a value over 255", { "0": 300 }],
    ["an exported shape without a 0x hex", { hex: "abcd", readableHex: "ab cd" }],
    ["an exported shape with an odd hex", { hex: "0xabc" }],
    ["an exported shape with a non-string hex", { hex: 12 }],
    ["a number", 42],
    ["null", null],
    ["a boolean", true],
  ])("should reject %s", (_, value) => {
    expect(canonicalise(value)).toBeNull();
  });

  it("should reject lists longer than 4096 bytes", () => {
    expect(canonicalise(new Array(4097).fill(1))).toBeNull();
    expect(canonicalise(indexMap(new Array(4097).fill(1)))).toBeNull();
  });
});

describe("canonicalBytes and canonicalText", () => {
  it("should copy the bytes and display them as 0x hex", () => {
    const source = Uint8Array.from([1, 2]);
    const canonical = canonicalBytes(source);
    source[0] = 9;
    expect(canonical.display).toBe("0x0102");
    expect(Array.from(canonical.bytes)).toEqual([1, 2]);
  });

  it("should encode text as UTF-16 code units", () => {
    expect(hex(canonicalText("Aé").bytes)).toBe("004100e9");
  });

  it("should keep text that looks like base64 in the text domain", () => {
    expect(canonicaliseString(base64(patternBytes(6, 1))).domain).toBe("text");
  });
});
