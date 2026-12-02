import {
  asciiOf,
  byteToHex,
  isPrintableAscii,
  isPrintableByte,
  parseHex,
  printableRuns,
  readUintBE,
  toHex,
} from "./hex";

describe("parseHex", () => {
  it("should decode lower and upper case pairs", () => {
    expect(Array.from(parseHex("e0Ff00") as Uint8Array)).toEqual([0xe0, 0xff, 0x00]);
  });

  it("should decode an empty string to no bytes", () => {
    expect(parseHex("")?.length).toBe(0);
  });

  it.each(["abc", "0x00", "zz", "e0 02", "e0\n"])("should reject %j", text => {
    expect(parseHex(text)).toBeNull();
  });
});

describe("toHex and byteToHex", () => {
  it("should encode bytes as lowercase pairs", () => {
    expect(toHex(Uint8Array.from([0, 10, 255]))).toBe("000aff");
  });

  it("should encode one byte as two uppercase digits", () => {
    expect(byteToHex(0x0b)).toBe("0B");
  });
});

describe("readUintBE", () => {
  it("should read a big-endian unsigned integer at an offset", () => {
    expect(readUintBE(Uint8Array.from([9, 0x80, 0, 0, 0x2c]), 1, 4)).toBe(0x8000002c);
  });

  it("should read zero bytes as zero", () => {
    expect(readUintBE(new Uint8Array(0), 0, 0)).toBe(0);
  });
});

describe("printable helpers", () => {
  it("should accept bytes between space and tilde", () => {
    expect(isPrintableByte(0x20)).toBe(true);
    expect(isPrintableByte(0x7e)).toBe(true);
    expect(isPrintableByte(0x7f)).toBe(false);
    expect(isPrintableByte(0x1f)).toBe(false);
  });

  it("should tell whether every byte is printable", () => {
    expect(isPrintableAscii(Uint8Array.from([0x41, 0x42]))).toBe(true);
    expect(isPrintableAscii(Uint8Array.from([0x41, 0x00]))).toBe(false);
  });

  it("should decode bytes as ASCII characters", () => {
    expect(asciiOf(Uint8Array.from([0x48, 0x69]))).toBe("Hi");
  });

  it("should list only the printable runs that reach the minimum length", () => {
    const bytes = Uint8Array.from([
      ...Array.from("short", char => char.charCodeAt(0)),
      0,
      ...Array.from("long enough", char => char.charCodeAt(0)),
      0x80,
      ...Array.from("tail run!", char => char.charCodeAt(0)),
    ]);
    expect(printableRuns(bytes, 8)).toEqual(["long enough", "tail run!"]);
  });
});
