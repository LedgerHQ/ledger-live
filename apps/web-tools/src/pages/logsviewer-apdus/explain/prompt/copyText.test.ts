import { buildCopyText } from "./copyText";

describe("buildCopyText", () => {
  it("should put part 1 in instructions, then part 2, then the user turn", () => {
    expect(buildCopyText(["PART1", "PART2"], "TURN")).toBe(
      "<instructions>\nPART1\n</instructions>\n\nPART2\n\nTURN",
    );
  });

  it("should skip part 2 when there is none", () => {
    expect(buildCopyText(["PART1"], "TURN")).toBe("<instructions>\nPART1\n</instructions>\n\nTURN");
  });
});
