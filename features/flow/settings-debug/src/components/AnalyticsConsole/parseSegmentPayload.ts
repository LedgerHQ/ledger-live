import type { WalletAppAnalyticsEvent } from "./AnalyticsConsole.types";

type SegmentEndpointType = "track" | "page" | "batch";

const MAX_PAYLOAD_BYTES = 128 * 1024;
const MAX_BATCH_ITEMS = 100;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const getSegmentEndpointType = (url: string): SegmentEndpointType | null => {
  if (!url.includes("/v1/")) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;

    switch (parsed.pathname) {
      case "/v1/t":
      case "/v1/track":
        return "track";
      case "/v1/p":
      case "/v1/page":
        return "page";
      case "/v1/b":
      case "/v1/batch":
        return "batch";
      default:
        return null;
    }
  } catch {
    return null;
  }
};

const toAnalyticsEvent = (
  record: Record<string, unknown>,
  fallbackType: "track" | "page" | null,
  manifestId: string,
): WalletAppAnalyticsEvent | null => {
  const type = typeof record.type === "string" ? record.type : fallbackType;
  const parsedTimestamp =
    typeof record.timestamp === "string" ? Date.parse(record.timestamp) : Number.NaN;
  const timestamp = Number.isFinite(parsedTimestamp) ? parsedTimestamp : Date.now();
  const eventProperties = isRecord(record.properties) ? record.properties : undefined;

  if (type === "track") {
    if (typeof record.event !== "string" || record.event.length === 0) return null;
    return {
      eventName: record.event,
      eventProperties,
      manifestId,
      timestamp,
    };
  }

  if (type === "page") {
    const pageName =
      typeof record.name === "string" && record.name.length > 0 ? `Page ${record.name}` : "Page";
    return {
      eventName: pageName,
      eventProperties,
      manifestId,
      timestamp,
    };
  }

  return null;
};

const parseBatchEvents = (batch: unknown, manifestId: string): WalletAppAnalyticsEvent[] => {
  if (!Array.isArray(batch)) return [];
  const events: WalletAppAnalyticsEvent[] = [];
  for (const item of batch.slice(0, MAX_BATCH_ITEMS)) {
    if (!isRecord(item)) continue;
    const event = toAnalyticsEvent(item, null, manifestId);
    if (event) events.push(event);
  }
  return events;
};

export const parseSegmentPayload = (
  url: string,
  rawBody: string | undefined,
  manifestId: string,
): WalletAppAnalyticsEvent[] => {
  const endpointType = getSegmentEndpointType(url);
  if (!endpointType || !rawBody || rawBody.length > MAX_PAYLOAD_BYTES) return [];

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return [];
  }

  if (!isRecord(payload)) return [];

  if (endpointType === "batch") {
    return parseBatchEvents(payload.batch, manifestId);
  }

  const event = toAnalyticsEvent(payload, endpointType, manifestId);
  return event ? [event] : [];
};
