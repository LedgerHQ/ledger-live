import { coinUILoaders } from "./coinUILoaders";

describe("coinUILoaders", () => {
  it("has no loader for a family that has not moved", () => {
    expect(coinUILoaders).not.toHaveProperty("bitcoin");
  });
});
