import { humanizeId } from "./humanizeId";

describe("humanizeId", () => {
  it("capitalises an id", () => {
    expect(humanizeId("beer")).toBe("Beer");
  });

  it("turns separators into spaces", () => {
    expect(humanizeId("ice-cream")).toBe("Ice cream");
    expect(humanizeId("dark_blue")).toBe("Dark blue");
  });

  it("keeps an empty id empty", () => {
    expect(humanizeId("")).toBe("");
  });
});
