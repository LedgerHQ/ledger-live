import { segmentAfterClose, segmentForKey } from "./segmentNavigation";

function strip(count = 3) {
  const group = document.createElement("div");
  const segments = Array.from({ length: count }, () => {
    const segment = document.createElement("button");
    segment.setAttribute("role", "radio");
    group.append(segment);
    return segment;
  });
  group.append(document.createElement("div"));
  return segments;
}

describe("segmentAfterClose", () => {
  it("is the next segment", () => {
    const [first, second] = strip();
    expect(segmentAfterClose(first)).toBe(second);
  });

  it("is the previous segment for the last one, not the pill after it", () => {
    const [, second, third] = strip();
    expect(segmentAfterClose(third)).toBe(second);
  });

  it("is nothing for a lone segment", () => {
    const [only] = strip(1);
    expect(segmentAfterClose(only)).toBeUndefined();
  });
});

describe("segmentForKey", () => {
  it.each(["ArrowRight", "ArrowDown"])("goes to the next segment with %s", key => {
    const [first, second] = strip();
    expect(segmentForKey(first, key)).toBe(second);
  });

  it.each(["ArrowLeft", "ArrowUp"])("goes to the previous segment with %s", key => {
    const [first, second] = strip();
    expect(segmentForKey(second, key)).toBe(first);
  });

  it("wraps around at both ends", () => {
    const [first, , third] = strip();
    expect(segmentForKey(third, "ArrowRight")).toBe(first);
    expect(segmentForKey(first, "ArrowLeft")).toBe(third);
  });

  it("goes to the ends with Home and End", () => {
    const [first, second, third] = strip();
    expect(segmentForKey(second, "Home")).toBe(first);
    expect(segmentForKey(second, "End")).toBe(third);
  });

  it("ignores other keys", () => {
    const [first] = strip();
    expect(segmentForKey(first, "a")).toBeUndefined();
  });
});
