import { DESCRIPTION_PREVIEW_LENGTH, truncateDescription } from "./truncateDescription";

const LONG = "a".repeat(DESCRIPTION_PREVIEW_LENGTH + 50);

describe("truncateDescription", () => {
  it("keeps a short description whole", () => {
    expect(truncateDescription("Short text", false)).toEqual({
      text: "Short text",
      isTruncatable: false,
    });
  });

  it("keeps a description of exactly the preview length whole", () => {
    const exact = "a".repeat(DESCRIPTION_PREVIEW_LENGTH);

    expect(truncateDescription(exact, false)).toEqual({ text: exact, isTruncatable: false });
  });

  it("cuts a long description and adds an ellipsis", () => {
    const { text, isTruncatable } = truncateDescription(LONG, false);

    expect(isTruncatable).toBe(true);
    expect(text).toBe(`${"a".repeat(DESCRIPTION_PREVIEW_LENGTH)}…`);
  });

  it("does not leave a space before the ellipsis", () => {
    const description = `${"a".repeat(DESCRIPTION_PREVIEW_LENGTH - 1)} ${"b".repeat(50)}`;

    expect(truncateDescription(description, false).text.endsWith(" …")).toBe(false);
  });

  it("returns the whole description once expanded", () => {
    expect(truncateDescription(LONG, true)).toEqual({ text: LONG, isTruncatable: true });
  });
});
