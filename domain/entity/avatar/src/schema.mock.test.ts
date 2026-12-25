import { mockAvatar } from "./schema.mock";

describe("mockAvatar", () => {
  it("builds a valid avatar", () => {
    expect(mockAvatar()).toEqual({ icon: "beer", color: "yellow" });
  });

  it("applies overrides", () => {
    expect(mockAvatar({ color: "blue" })).toEqual({ icon: "beer", color: "blue" });
  });
});
