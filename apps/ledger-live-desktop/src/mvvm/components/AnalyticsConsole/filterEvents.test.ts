import { filterAnalyticsEvents } from "./filterEvents";
import type { LoggableEventRenderable } from "./types";

const makeEvent = (overrides: Partial<LoggableEventRenderable> = {}): LoggableEventRenderable => ({
  id: 1,
  eventName: "Portfolio Viewed",
  date: new Date("2026-01-01T10:00:00Z"),
  ...overrides,
});

describe("filterAnalyticsEvents", () => {
  const events: LoggableEventRenderable[] = [
    makeEvent({ id: 1, eventName: "SyncSuccess" }),
    makeEvent({
      id: 2,
      eventName: "Swap Clicked",
      source: "swap-live-app",
      eventProperties: { provider: "changelly" },
    }),
    makeEvent({
      id: 3,
      eventName: "Account Opened",
      eventPropertiesWithoutExtra: { currency: "bitcoin", action: "swap" },
    }),
    makeEvent({
      id: 4,
      eventName: "Open Swap Flow",
    }),
  ];

  it("hides Sync* events when hideSyncEvents is true", () => {
    const result = filterAnalyticsEvents(events, { hideSyncEvents: true, searchQuery: "" });
    expect(result.map(e => e.id)).toEqual([2, 3, 4]);
  });

  it("returns only eventName matches when available (ranked for flex-col-reverse)", () => {
    const result = filterAnalyticsEvents(events, { hideSyncEvents: false, searchQuery: "swap" });
    // id 4 includes "swap" in eventName (score 1), id 2 startsWith "swap" (score 2); id 3 (properties only) is excluded
    expect(result.map(e => e.id)).toEqual([4, 2]);
  });

  it("falls back to properties when no eventName matches", () => {
    const result = filterAnalyticsEvents(events, {
      hideSyncEvents: false,
      searchQuery: "bitcoin",
    });
    expect(result.map(e => e.id)).toEqual([3]);
  });

  it("filters by sourceFilter (desktop vs live-apps)", () => {
    expect(
      filterAnalyticsEvents(events, {
        hideSyncEvents: false,
        searchQuery: "",
        sourceFilter: "desktop",
      }).map(e => e.id),
    ).toEqual([1, 3, 4]);

    expect(
      filterAnalyticsEvents(events, {
        hideSyncEvents: false,
        searchQuery: "",
        sourceFilter: "live-apps",
      }).map(e => e.id),
    ).toEqual([2]);
  });
});
