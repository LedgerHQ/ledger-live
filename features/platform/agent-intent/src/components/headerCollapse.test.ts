import {
  collapsedTitleOpacity,
  headerCollapse,
  heroImageOpacity,
  heroTransform,
} from "./headerCollapse";

describe("headerCollapse", () => {
  it("should go from open to collapsed over the first 120px of scroll, eased at both ends", () => {
    expect(headerCollapse(-20)).toBe(0);
    expect(headerCollapse(0)).toBe(0);
    expect(headerCollapse(30)).toBeCloseTo(0.15625);
    expect(headerCollapse(60)).toBe(0.5);
    expect(headerCollapse(120)).toBe(1);
    expect(headerCollapse(300)).toBe(1);
  });

  it("should sink the hero 24px and shrink it by 12% once collapsed", () => {
    expect(heroTransform(0)).toEqual([{ translateY: 0 }, { scale: 1 }]);
    expect(heroTransform(1)).toEqual([{ translateY: 24 }, { scale: 0.88 }]);
  });

  it("should fade the hero image to 15% once collapsed", () => {
    expect(heroImageOpacity(0)).toBe(1);
    expect(heroImageOpacity(1)).toBeCloseTo(0.15);
  });

  it("should bring the collapsed title in only over the last 40% of the collapse", () => {
    expect(collapsedTitleOpacity(0)).toBe(0);
    expect(collapsedTitleOpacity(0.6)).toBe(0);
    expect(collapsedTitleOpacity(0.8)).toBeCloseTo(0.5);
    expect(collapsedTitleOpacity(1)).toBe(1);
  });
});
