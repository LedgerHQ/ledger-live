import { circleAppearDelayMs } from "./agentMarkMotion";
import { AGENT_MARK_SHAPES } from "./agentMarkDesign";

describe("circleAppearDelayMs", () => {
  it("should lay down the base dots first and the shape last, as on the web app", () => {
    expect(circleAppearDelayMs(24, 40)).toBe(0);
    expect(circleAppearDelayMs(8, 24)).toBe(70);
    expect(circleAppearDelayMs(40, 8)).toBe(680);
  });

  it("should snap the shapes' off-grid circles to their grid place", () => {
    expect(circleAppearDelayMs(33, 32)).toBe(circleAppearDelayMs(32, 32));
    expect(circleAppearDelayMs(16, 15)).toBe(circleAppearDelayMs(16, 16));
  });

  it("should give every circle of every shape a delay within the 680ms sequence", () => {
    for (const shape of AGENT_MARK_SHAPES) {
      for (const [x, y] of shape) {
        expect(circleAppearDelayMs(x, y)).toBeGreaterThanOrEqual(0);
        expect(circleAppearDelayMs(x, y)).toBeLessThanOrEqual(680);
      }
    }
  });
});
