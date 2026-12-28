import {
  barLift,
  barMarkScale,
  barMarkSlot,
  barTitleTransform,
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

  it("should shrink the bar's title to 80% and lift it to the middle of a 52px bar", () => {
    expect(barTitleTransform(0.5)).toEqual([{ translateY: -3 }, { scale: 0.9 }]);
    expect(barTitleTransform(1)).toEqual([{ translateY: -6 }, { scale: 0.8 }]);
    expect(barLift(1)).toBe(-6);
  });

  it("should open a 28px slot for the mark and grow it to its full size", () => {
    expect(barMarkSlot(0)).toEqual({ width: 0, paddingEnd: 0 });
    expect(barMarkSlot(1)).toEqual({ width: 28, paddingEnd: 8 });
    expect(barMarkScale(0)).toBeCloseTo(0.6);
    expect(barMarkScale(1)).toBeCloseTo(1);
  });

  it("should bring the collapsed title in only over the last 40% of the collapse", () => {
    expect(collapsedTitleOpacity(0)).toBe(0);
    expect(collapsedTitleOpacity(0.6)).toBe(0);
    expect(collapsedTitleOpacity(0.8)).toBeCloseTo(0.5);
    expect(collapsedTitleOpacity(1)).toBe(1);
  });
});
