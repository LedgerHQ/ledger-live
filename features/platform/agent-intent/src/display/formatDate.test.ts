import { formatNumericDate, formatShortDate } from "./formatDate";

describe("formatDate", () => {
  it("should format a date by day, short month and year", () => {
    expect(formatShortDate("2026-04-16T12:00:00Z")).toBe("16 Apr 2026");
  });

  it("should format a date as day, month and year digits", () => {
    expect(formatNumericDate("2026-04-16T12:00:00Z")).toBe("16/04/2026");
  });
});
