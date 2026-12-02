import { formatDate } from "./formatDate";

describe("formatDate", () => {
  it("should format an ISO date by day, short month and year", () => {
    expect(formatDate("2026-04-16T09:00:00Z")).toBe("16 Apr 2026");
  });
});
