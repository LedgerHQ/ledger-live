import { chunk } from "./chunk";

describe("chunk", () => {
  it("splits items into rows of the given size", () => {
    expect(chunk([1, 2, 3, 4, 5, 6, 7, 8], 4)).toEqual([
      [1, 2, 3, 4],
      [5, 6, 7, 8],
    ]);
  });

  it("keeps the remainder in a shorter last row", () => {
    expect(chunk([1, 2, 3, 4, 5], 4)).toEqual([[1, 2, 3, 4], [5]]);
  });

  it("returns no row for no item", () => {
    expect(chunk([], 4)).toEqual([]);
  });
});
