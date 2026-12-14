import type { WebviewAnalyticsEvent } from "~/bridge/contract";

type SegmentEndpointType = "track" | "page" | "batch";

const MAX_UPLOAD_BYTES = 128 * 1024;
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
): WebviewAnalyticsEvent | null => {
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

const readUploadJson = (uploadData: Electron.UploadData[]): Record<string, unknown> | null => {
  let totalBytes = 0;
  const buffers: Buffer[] = [];
  for (const part of uploadData) {
    if (!part.bytes) continue;
    totalBytes += part.bytes.byteLength;
    if (totalBytes > MAX_UPLOAD_BYTES) return null;
    buffers.push(part.bytes);
  }
  if (buffers.length === 0) return null;

  try {
    const payload: unknown = JSON.parse(Buffer.concat(buffers).toString("utf8"));
    return isRecord(payload) ? payload : null;
  } catch {
    return null;
  }
};

const parseBatchEvents = (batch: unknown, manifestId: string): WebviewAnalyticsEvent[] => {
  if (!Array.isArray(batch)) return [];
  const events: WebviewAnalyticsEvent[] = [];
  for (const item of batch.slice(0, MAX_BATCH_ITEMS)) {
    if (!isRecord(item)) continue;
    const event = toAnalyticsEvent(item, null, manifestId);
    if (event) events.push(event);
  }
  return events;
};

export const parseSegmentUploadData = (
  url: string,
  uploadData: Electron.UploadData[] | undefined,
  manifestId: string,
): WebviewAnalyticsEvent[] => {
  const endpointType = getSegmentEndpointType(url);
  if (!endpointType || !uploadData || uploadData.length === 0) return [];

  const payload = readUploadJson(uploadData);
  if (!payload) return [];

  if (endpointType === "batch") {
    return parseBatchEvents(payload.batch, manifestId);
  }

  const event = toAnalyticsEvent(payload, endpointType, manifestId);
  return event ? [event] : [];
};
