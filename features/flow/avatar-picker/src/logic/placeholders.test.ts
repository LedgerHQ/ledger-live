import { ICONS_PER_ROW } from "../constants";
import { placeholderColors, placeholderIconRows } from "./placeholders";

describe("placeholders", () => {
  it("fills every icon row to the width of the loaded grid", () => {
    expect(placeholderIconRows.length).toBeGreaterThan(0);
    placeholderIconRows.forEach(row => expect(row).toHaveLength(ICONS_PER_ROW));
  });

  it("gives every placeholder a distinct key", () => {
    const ids = [...placeholderIconRows.flat(), ...placeholderColors];

    expect(new Set(ids).size).toBe(ids.length);
  });
});
