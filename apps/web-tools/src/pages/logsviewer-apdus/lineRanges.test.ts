import { locateEntryLines } from "./lineRanges";

const ENTRY_A = { type: "apdu", message: "=> b001000000" };
const ENTRY_B = { type: "apdu", message: "<= 9000" };

function pretty(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

describe("locateEntryLines", () => {
  it("should give the first and last line of every element of a pretty-printed array", () => {
    expect(locateEntryLines(pretty([ENTRY_A, ENTRY_B]), 2)).toEqual([
      { from: 2, to: 5 },
      { from: 6, to: 9 },
    ]);
  });

  it("should give the same line to an array printed on one line", () => {
    expect(locateEntryLines(JSON.stringify([ENTRY_A, ENTRY_B]), 2)).toEqual([
      { from: 1, to: 1 },
      { from: 1, to: 1 },
    ]);
  });

  it("should handle scalar and nested array elements", () => {
    expect(locateEntryLines('[1,\n"two",\n[3,\n4],\ntrue]', 4)).toEqual([
      { from: 1, to: 1 },
      { from: 2, to: 2 },
      { from: 3, to: 4 },
      { from: 5, to: 5 },
    ]);
  });

  it("should ignore structural characters, quotes and escapes inside strings", () => {
    const tricky = { message: 'a "quoted" ], } , [ { \\ value' };
    expect(locateEntryLines(pretty([tricky, ENTRY_B]), 2)).toEqual([
      { from: 2, to: 4 },
      { from: 5, to: 8 },
    ]);
  });

  it("should find the array wrapped in an object after other properties", () => {
    const wrapped = { version: 1, meta: { list: [1, 2] }, logs: [ENTRY_A, ENTRY_B], after: [9] };
    expect(locateEntryLines(pretty(wrapped), 2)).toEqual([
      { from: 10, to: 13 },
      { from: 14, to: 17 },
    ]);
  });

  it("should handle CRLF line endings and tabs", () => {
    expect(locateEntryLines('[\r\n\t{"a":1},\r\n\t{"a":2}\r\n]', 2)).toEqual([
      { from: 2, to: 2 },
      { from: 3, to: 3 },
    ]);
  });

  it("should give an empty list for an empty array", () => {
    expect(locateEntryLines("[]", 0)).toEqual([]);
  });

  it("should locate newline-delimited entries by their line, skipping noise", () => {
    const text = [JSON.stringify(ENTRY_A), "", "not json", `  ${JSON.stringify(ENTRY_B)}  `].join(
      "\n",
    );
    expect(locateEntryLines(text, 2)).toEqual([
      { from: 1, to: 1 },
      { from: 4, to: 4 },
    ]);
  });

  it("should give nothing when the count does not match the parsed entries", () => {
    expect(locateEntryLines(pretty([ENTRY_A, ENTRY_B]), 3)).toEqual([]);
  });

  it("should give nothing for a document without an array", () => {
    expect(locateEntryLines('{"a": 1}', 1)).toEqual([]);
    expect(locateEntryLines("5", 1)).toEqual([]);
    expect(locateEntryLines('"text"', 1)).toEqual([]);
  });
});
