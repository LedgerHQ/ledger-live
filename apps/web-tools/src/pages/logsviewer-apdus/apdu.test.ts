import {
  ascii,
  byteToHex,
  hexToBytes,
  normalizeHex,
  parseApdu,
  parseAppAndVersion,
  parseResponse,
  readLengthValue,
} from "./apdu";

describe("normalizeHex", () => {
  it("should lowercase and strip whitespace and the 0x prefix when the input is valid hex", () => {
    expect(normalizeHex(" 0xB0 01\n00 00 ")).toBe("b0010000");
  });

  it("should return undefined when the input has an odd length", () => {
    expect(normalizeHex("b00")).toBeUndefined();
  });

  it("should return undefined when the input contains non-hex characters", () => {
    expect(normalizeHex("zz")).toBeUndefined();
  });

  it("should return undefined when the input is empty", () => {
    expect(normalizeHex("")).toBeUndefined();
  });
});

describe("hexToBytes and byteToHex", () => {
  it("should convert hex to bytes when the hex is valid", () => {
    expect(hexToBytes("00ff10")).toEqual([0, 255, 16]);
  });

  it("should pad single digit bytes when formatting a byte", () => {
    expect(byteToHex(10)).toBe("0a");
  });
});

describe("parseApdu", () => {
  it("should parse the header and leave data empty when the APDU has 4 bytes", () => {
    expect(parseApdu("e0010203")).toEqual({
      cla: 0xe0,
      ins: 0x01,
      p1: 0x02,
      p2: 0x03,
      data: [],
      key: "e001",
    });
  });

  it("should skip the Lc byte when the APDU has 5 or more bytes", () => {
    expect(parseApdu("b001000003aabbcc")).toMatchObject({ key: "b001", data: [0xaa, 0xbb, 0xcc] });
  });

  it("should return undefined when the APDU is shorter than 4 bytes", () => {
    expect(parseApdu("e00102")).toBeUndefined();
  });
});

describe("parseResponse", () => {
  it("should return the status word and no data when the response has only a status word", () => {
    expect(parseResponse("9000")).toEqual({ data: [], statusWord: "9000" });
  });

  it("should split data and status word when the response carries data", () => {
    expect(parseResponse("aabb6985")).toEqual({ data: [0xaa, 0xbb], statusWord: "6985" });
  });

  it("should return undefined when the response is shorter than 2 bytes", () => {
    expect(parseResponse("90")).toBeUndefined();
  });
});

describe("ascii", () => {
  it("should decode bytes as characters when given printable bytes", () => {
    expect(ascii([0x45, 0x74, 0x68])).toBe("Eth");
  });
});

describe("readLengthValue", () => {
  it("should read the value and the next offset when the length fits", () => {
    expect(readLengthValue([2, 0xaa, 0xbb, 9], 0)).toEqual({ value: [0xaa, 0xbb], next: 3 });
  });

  it("should return undefined when the offset is past the end", () => {
    expect(readLengthValue([1, 2], 2)).toBeUndefined();
  });

  it("should return undefined when the length overruns the bytes", () => {
    expect(readLengthValue([3, 0xaa], 0)).toBeUndefined();
  });
});

describe("parseAppAndVersion", () => {
  it("should read the app name and version when the format byte is 1", () => {
    expect(parseAppAndVersion([1, 3, 0x45, 0x54, 0x48, 1, 0x31, 1, 2])).toEqual({
      name: "ETH",
      version: "1",
    });
  });

  it("should return undefined when the format byte is not 1", () => {
    expect(parseAppAndVersion([2, 3, 0x45, 0x54, 0x48, 1, 0x31])).toBeUndefined();
  });

  it("should return undefined when the name is truncated", () => {
    expect(parseAppAndVersion([1, 5, 0x45])).toBeUndefined();
  });

  it("should return undefined when the version is missing", () => {
    expect(parseAppAndVersion([1, 1, 0x45])).toBeUndefined();
  });
});
