import { renderHook } from "@tests/test-renderer";
import type { DonutSegment } from "@ledgerhq/lumen-ui-rnative/visualization";
import { useGroupedDonutSeries } from "../useGroupedDonutSeries";

const segment = (id: string, value: number): DonutSegment => ({ id, label: id, value });

const group = (segments: DonutSegment[]) =>
  renderHook(() => useGroupedDonutSeries(segments)).result.current;

describe("useGroupedDonutSeries", () => {
  it("keeps every segment that is at least 0.1% of the total", () => {
    const { segments, others } = group([segment("a", 0.5), segment("b", 0.49), segment("c", 0.01)]);

    expect(segments.map(({ id }) => id)).toEqual(["a", "b", "c"]);
    expect(others).toEqual([]);
  });

  it("groups the segments below 0.1% into one other segment", () => {
    const { segments } = group([
      segment("a", 0.7),
      segment("b", 0.2993),
      segment("c", 0.0004),
      segment("d", 0.0003),
    ]);

    expect(segments.map(({ id }) => id)).toEqual(["a", "b", "others"]);
    expect(segments[2].value).toBeCloseTo(0.0007, 6);
  });

  it("names the other segment Other", () => {
    const { segments } = group([segment("a", 0.9992), segment("b", 0.0005), segment("c", 0.0003)]);

    expect(segments[1]).toEqual(expect.objectContaining({ id: "others", label: "Other" }));
  });

  it("lists the segments that were grouped", () => {
    const { others } = group([segment("a", 0.9992), segment("b", 0.0005), segment("c", 0.0003)]);

    expect(others.map(({ id }) => id)).toEqual(["b", "c"]);
  });

  it("keeps a lone small segment on its own", () => {
    const { segments, others } = group([segment("a", 0.9996), segment("b", 0.0004)]);

    expect(segments.map(({ id }) => id)).toEqual(["a", "b"]);
    expect(others).toEqual([]);
  });

  it("groups several segments without any weight", () => {
    const { segments } = group([segment("a", 1), segment("b", 0), segment("c", 0)]);

    expect(segments).toEqual([
      expect.objectContaining({ id: "a" }),
      expect.objectContaining({ id: "others", value: 0 }),
    ]);
  });

  it("sorts the segments from the heaviest to the lightest", () => {
    const { segments } = group([segment("a", 0.2), segment("b", 0.5), segment("c", 0.3)]);

    expect(segments.map(({ id }) => id)).toEqual(["b", "c", "a"]);
  });

  it("returns nothing for an empty series", () => {
    expect(group([]).segments).toEqual([]);
  });
});
