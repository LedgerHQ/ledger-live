import { illustrationBoxSize, illustrationSize } from "./illustrationSize";

describe("illustrationSize", () => {
  it("fills the box for the offer", () => {
    expect(illustrationSize("offer")).toBe(illustrationBoxSize);
  });

  it("draws the success animation at the box size", () => {
    expect(illustrationSize("success")).toBe(illustrationBoxSize);
  });

  it("keeps the same scale for the synchronizing animation, drawn on a smaller canvas", () => {
    const scale = illustrationSize("success") / 76;

    expect(illustrationSize("synchronizing")).toBe(Math.round(72 * scale));
    expect(illustrationSize("synchronizing")).toBeLessThan(illustrationBoxSize);
  });
});
