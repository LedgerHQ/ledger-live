import type { LoggableEventRenderable, SourceFilter } from "./AnalyticsConsoleView.types";

const matchesSourceFilter = (
  event: LoggableEventRenderable,
  sourceFilter: SourceFilter,
): boolean => {
  if (sourceFilter === "app") return !event.source;
  if (sourceFilter === "wallet-apps") return Boolean(event.source);
  return true;
};

const getSerializedProps = (event: LoggableEventRenderable): string => {
  const props = event.eventProperties ?? event.eventPropertiesWithoutExtra;
  if (!props) return "";
  try {
    return JSON.stringify(props).toLowerCase();
  } catch {
    return "";
  }
};

const getEventNameScore = (event: LoggableEventRenderable, normalizedQuery: string): number => {
  const eventName = event.eventName.toLowerCase();
  if (eventName === normalizedQuery) return 3;
  if (eventName.startsWith(normalizedQuery)) return 2;
  if (eventName.includes(normalizedQuery)) return 1;
  return 0;
};

export const isSyncEventName = (eventName: string): boolean => eventName.startsWith("Sync");

export const filterAnalyticsEvents = (
  items: LoggableEventRenderable[],
  options: { hideSyncEvents: boolean; searchQuery: string; sourceFilter?: SourceFilter },
): LoggableEventRenderable[] => {
  const normalizedQuery = options.searchQuery.trim().toLowerCase();
  const sourceFilter = options.sourceFilter ?? "all";

  const baseFiltered = items.filter(
    event =>
      !(options.hideSyncEvents && isSyncEventName(event.eventName)) &&
      matchesSourceFilter(event, sourceFilter),
  );

  if (!normalizedQuery) return baseFiltered;

  const eventNameMatches = baseFiltered
    .map((event, index) => ({ event, index, score: getEventNameScore(event, normalizedQuery) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map(({ event }) => event);

  if (eventNameMatches.length > 0) {
    return eventNameMatches;
  }

  return baseFiltered.filter(
    event =>
      event.source?.toLowerCase().includes(normalizedQuery) ||
      getSerializedProps(event).includes(normalizedQuery),
  );
};
