import { getTimeAgo } from "./getTimeAgo";

const NOW = new Date("2026-12-07T12:00:00Z").getTime();
const ago = (ms: number) => new Date(NOW - ms).toISOString();

describe("getTimeAgo", () => {
  it("counts minutes under an hour", () => {
    expect(getTimeAgo(ago(5 * 60_000), NOW)).toEqual({ unit: "minutes", count: 5 });
  });

  it("never goes below one minute", () => {
    expect(getTimeAgo(ago(1_000), NOW)).toEqual({ unit: "minutes", count: 1 });
  });

  it("counts hours under a day", () => {
    expect(getTimeAgo(ago(21 * 3_600_000), NOW)).toEqual({ unit: "hours", count: 21 });
  });

  it("counts days from 24 hours", () => {
    expect(getTimeAgo(ago(49 * 3_600_000), NOW)).toEqual({ unit: "days", count: 2 });
  });

  it("treats a date in the future as just published", () => {
    expect(getTimeAgo(ago(-60_000), NOW)).toEqual({ unit: "minutes", count: 1 });
  });
});
