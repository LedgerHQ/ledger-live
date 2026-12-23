import {
  DOT_FIELD_STILLS,
  type DotGroup,
  dotFieldCurtain,
  dotFieldDim,
  dotFieldStill,
  dotFieldStillOpacity,
  mixTones,
} from "./agentDotField";

const WIDTH = 390;

/** The motion spec's dot at the top of the page and the start of the loop. */
function specDot(x: number, y: number) {
  const k = (2 * Math.PI) / (WIDTH * 0.9);
  const wave =
    0.5 +
    0.32 * Math.sin(k * (0.8 * x + 0.6 * y)) +
    0.18 * Math.sin(1.9 * k * (0.3 * x - 0.95 * y) + 1.3);
  const corner = 1 - 1.05 * Math.hypot((WIDTH - x) / (1.3 * WIDTH), y / 380);
  const mask = Math.min(1, 1.6 * Math.max(0, corner)) * (y < 140 ? 1 : 1 - (y - 140) / 260);
  return { size: 1.1 + 2.6 * wave * mask, opacity: (0.15 + 0.45 * wave) * mask };
}

function dotAt(groups: DotGroup[], x: number, y: number) {
  return groups.find(({ path }) => path.includes(`M${x} ${y}h0`));
}

describe("dotFieldStill", () => {
  it.each([
    [387, 3],
    [195, 99],
    [345, 279],
    [303, 105],
  ])("should draw the dot at %i, %i about as the web app does", (x, y) => {
    const dot = dotAt(dotFieldStill(WIDTH, 0), x, y);
    const expected = specDot(x, y);

    expect(Math.abs((dot?.size ?? 0) - expected.size)).toBeLessThan(0.3);
    expect(Math.abs((dot?.opacity ?? 0) - expected.opacity)).toBeLessThan(0.06);
  });

  it("should leave out the dots that have faded away", () => {
    expect(dotAt(dotFieldStill(WIDTH, 0), 3, 397)).toBeUndefined();
  });

  it("should move the waves from one still to the next and close the loop after the last", () => {
    const first = dotFieldStill(WIDTH, 0);

    expect(dotFieldStill(WIDTH, 1)).not.toEqual(first);
    expect(dotFieldStill(WIDTH, DOT_FIELD_STILLS)).toEqual(first);
  });
});

function opacities(phase: number) {
  return Array.from({ length: DOT_FIELD_STILLS }, (_, still) => dotFieldStillOpacity(still, phase));
}

describe("dotFieldStillOpacity", () => {
  it("should show one still alone on its own turn", () => {
    expect(opacities(3)).toEqual([0, 0, 0, 1, 0, 0, 0, 0].map(share => expect.closeTo(share)));
  });

  it("should fade the last still into the first", () => {
    const shown = opacities(7.5).flatMap((opacity, still) => (opacity > 0 ? [still] : []));

    expect(shown).toEqual([0, 7]);
    expect(opacities(DOT_FIELD_STILLS)).toEqual(opacities(0));
  });

  it("should keep the brightness of a dot steady while two stills overlap", () => {
    const dotOpacity = 0.4;
    for (const phase of [0, 0.2, 0.5, 0.8]) {
      const covered = opacities(phase).reduce((rest, share) => rest * (1 - dotOpacity * share), 1);
      expect(1 - covered).toBeCloseTo(dotOpacity);
    }
  });
});

describe("dotFieldCurtain", () => {
  it("should leave the dots alone at the top and hide them below the band once folded", () => {
    expect(dotFieldCurtain(-20)).toEqual(dotFieldCurtain(0));
    expect(dotFieldCurtain(0).top).toBe(400);

    const { top, fade } = dotFieldCurtain(260);
    expect(top + fade).toBeLessThan(120);
    expect(dotFieldCurtain(900)).toEqual({ top, fade });
  });

  it("should dim the dots by 30% on the way", () => {
    expect([-20, 0, 130, 260, 900].map(dotFieldDim)).toEqual([1, 1, 0.85, 0.7, 0.7]);
  });
});

describe("mixTones", () => {
  it("should go from the first tone at a trough to the second at a crest", () => {
    expect(mixTones(["#25431F", "#86D177"], 0)).toBe("rgb(37, 67, 31)");
    expect(mixTones(["#000000", "#FFFFFF"], 0.5)).toBe("rgb(128, 128, 128)");
    expect(mixTones(["#25431F", "#86D177"], 1)).toBe("rgb(134, 209, 119)");
  });
});
