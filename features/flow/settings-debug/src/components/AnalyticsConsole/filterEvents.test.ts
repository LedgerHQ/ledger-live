import { filterAnalyticsEvents } from "./filterEvents";
import type { LoggableEventRenderable } from "./AnalyticsConsoleView.types";

const date = new Date("2026-01-01T10:00:00Z");
const events: LoggableEventRenderable[] = [
  { id: 1, eventName: "SyncSuccess", date },
  { id: 2, eventName: "Swap Clicked", source: "swap-live-app", date },
  {
    id: 3,
    eventName: "Account Opened",
    eventPropertiesWithoutExtra: { currency: "bitcoin" },
    date,
  },
  { id: 4, eventName: "Open Swap Flow", date },
];

describe("filterAnalyticsEvents", () => {
  it("hides Sync* events", () => {
    expect(
      filterAnalyticsEvents(events, { hideSyncEvents: true, searchQuery: "" }).map(e => e.id),
    ).toEqual([2, 3, 4]);
  });

  it("ranks eventName matches and falls back to source/properties", () => {
    expect(
      filterAnalyticsEvents(events, { hideSyncEvents: false, searchQuery: "swap" }).map(e => e.id),
    ).toEqual([4, 2]);
    expect(
      filterAnalyticsEvents(events, { hideSyncEvents: false, searchQuery: "bitcoin" }).map(
        e => e.id,
      ),
    ).toEqual([3]);
    expect(
      filterAnalyticsEvents(events, { hideSyncEvents: false, searchQuery: "swap-live-app" }).map(
        e => e.id,
      ),
    ).toEqual([2]);
  });

  it("filters by sourceFilter", () => {
    expect(
      filterAnalyticsEvents(events, {
        hideSyncEvents: false,
        searchQuery: "",
        sourceFilter: "app",
      }).map(e => e.id),
    ).toEqual([1, 3, 4]);
    expect(
      filterAnalyticsEvents(events, {
        hideSyncEvents: false,
        searchQuery: "",
        sourceFilter: "wallet-apps",
      }).map(e => e.id),
    ).toEqual([2]);
  });
});
