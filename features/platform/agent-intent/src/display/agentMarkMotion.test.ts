import { AGENT_MARK_SHAPES } from "./agentMarkDesign";
import { AGENT_MARK_MOTIONS, markDotScale, markNecksPath } from "./agentMarkMotion";

const logo12 = AGENT_MARK_MOTIONS[11];

function dotAt(x: number, y: number) {
  const dot = logo12.dots.find(candidate => candidate.x === x && candidate.y === y);
  if (!dot) throw new Error(`no dot at ${x},${y}`);
  return dot;
}

describe("AGENT_MARK_MOTIONS", () => {
  it("should time every circle of every shape", () => {
    expect(AGENT_MARK_MOTIONS.map(({ dots }) => dots.length)).toEqual(
      AGENT_MARK_SHAPES.map(circles => circles.length),
    );
    for (const { dots, durationMs } of AGENT_MARK_MOTIONS) {
      const delays = dots.map(({ delayMs }) => delayMs);
      expect(Math.min(...delays)).toBe(0);
      expect(Math.max(...delays) + 620).toBe(durationMs);
    }
  });

  it("should match the delays of the motion spec for its example, Logo 12", () => {
    expect(logo12.dots.map(({ delayMs }) => delayMs)).toEqual([
      540, 140, 140, 610, 330, 400, 70, 610, 470, 680, 70, 0, 140,
    ]);
  });

  it("should lay down one tone of a shape before the other", () => {
    for (const { dots } of AGENT_MARK_MOTIONS) {
      const delays = (highlighted: boolean) =>
        dots.filter(dot => dot.highlighted === highlighted).map(({ delayMs }) => delayMs);
      const [first, second] = [delays(true), delays(false)].sort((a, b) => a[0] - b[0]);
      const isOrdered =
        Math.max(...first) < Math.min(...second) || Math.max(...second) < Math.min(...first);
      expect(isOrdered).toBe(true);
    }
  });
});

describe("markDotScale", () => {
  const { durationMs } = logo12;

  it("should keep a dot hidden until its turn", () => {
    expect(markDotScale(0, 0, durationMs)).toBe(0);
    expect(markDotScale(540, 540, durationMs)).toBe(0);
  });

  it("should end every dot at its full size", () => {
    for (const { delayMs } of logo12.dots) {
      expect(markDotScale(durationMs, delayMs, durationMs)).toBe(1);
    }
  });

  it("should overshoot by 1.5% as the spec's spring does", () => {
    const scales = Array.from({ length: 621 }, (_, ms) => markDotScale(680 + ms, 680, durationMs));
    expect(Math.max(...scales)).toBeCloseTo(1.015, 3);
  });
});

describe("markNecksPath", () => {
  const { durationMs } = logo12;

  it("should join two dots that touch while the mark appears", () => {
    const path = markNecksPath([[dotAt(16, 32), dotAt(24, 40)]], 450, durationMs);

    expect(path).toMatch(/^M[\d. ]+A[\d. ]+L[\d. ]+A[\d. ]+Z$/);
  });

  it("should draw nothing before the dots appear, between dots far apart, or at the end", () => {
    expect(markNecksPath(logo12.necks, 0, durationMs)).toBe("");
    expect(markNecksPath([[dotAt(8, 8), dotAt(40, 40)]], 900, durationMs)).toBe("");
    expect(markNecksPath(logo12.necks, durationMs, durationMs)).toBe("");
  });

  it("should never draw a broken number, for any shape at any moment", () => {
    for (const { necks, durationMs: total } of AGENT_MARK_MOTIONS) {
      for (let ms = 0; ms <= total; ms += 16) {
        expect(markNecksPath(necks, ms, total)).not.toMatch(/NaN|Infinity/);
      }
    }
  });
});
