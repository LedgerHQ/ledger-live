import { getSegmentEndpointType, parseSegmentPayload } from "./parseSegmentPayload";

const ts = "2026-01-01T10:00:00.000Z";

describe("parseSegmentPayload", () => {
  it.each([
    ["https://api.segment.io/v1/t", "track"],
    ["https://api.segment.io/v1/p", "page"],
    ["https://api.segment.io/v1/b", "batch"],
    ["https://api.segment.io/v1/identify", null],
  ])("detects endpoint type for %s", (url, expected) => {
    expect(getSegmentEndpointType(url)).toBe(expected);
  });

  it("parses track, page and batch payloads", () => {
    expect(
      parseSegmentPayload(
        "https://api.segment.io/v1/t",
        JSON.stringify({ event: "Swap", properties: { a: 1 }, timestamp: ts }),
        "swap",
      ),
    ).toEqual([
      {
        eventName: "Swap",
        eventProperties: { a: 1 },
        manifestId: "swap",
        timestamp: Date.parse(ts),
      },
    ]);

    expect(
      parseSegmentPayload(
        "https://api.segment.io/v1/p",
        JSON.stringify({ name: "Quote", timestamp: ts }),
        "swap",
      ),
    ).toEqual([
      {
        eventName: "Page Quote",
        eventProperties: undefined,
        manifestId: "swap",
        timestamp: Date.parse(ts),
      },
    ]);

    expect(
      parseSegmentPayload(
        "https://api.segment.io/v1/b",
        JSON.stringify({
          batch: [
            { type: "track", event: "Clicked", timestamp: ts },
            { type: "identify", userId: "1" },
          ],
        }),
        "earn",
      ),
    ).toEqual([
      {
        eventName: "Clicked",
        eventProperties: undefined,
        manifestId: "earn",
        timestamp: Date.parse(ts),
      },
    ]);
  });

  it("ignores invalid or oversized payloads", () => {
    expect(parseSegmentPayload("https://api.segment.io/v1/t", "{bad", "earn")).toEqual([]);
    expect(
      parseSegmentPayload("https://api.segment.io/v1/t", "a".repeat(128 * 1024 + 1), "earn"),
    ).toEqual([]);
  });
});
