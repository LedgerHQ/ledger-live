import { relativeTime } from "./relativeTime";

const NOW = new Date("2026-03-01T12:00:00.000Z");
const at = (ms: number) => new Date(NOW.getTime() + ms);
const HOUR = 60 * 60 * 1000;

describe("relativeTime", () => {
  it("tells hours ahead", () => {
    expect(relativeTime(at(3 * HOUR), NOW)).toBe("in 3 hours");
  });

  it("tells tomorrow for a day ahead", () => {
    expect(relativeTime(at(24 * HOUR), NOW)).toBe("tomorrow");
  });

  it("tells minutes ahead", () => {
    expect(relativeTime(at(5 * 60 * 1000), NOW)).toBe("in 5 minutes");
  });

  it("tells seconds when under a minute", () => {
    expect(relativeTime(at(20 * 1000), NOW)).toBe("in 20 seconds");
  });
});
