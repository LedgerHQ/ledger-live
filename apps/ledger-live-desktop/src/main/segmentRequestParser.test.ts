import { getSegmentEndpointType, parseSegmentUploadData } from "./segmentRequestParser";

const toUploadData = (body: unknown): Electron.UploadData[] => [
  { bytes: Buffer.from(typeof body === "string" ? body : JSON.stringify(body), "utf8") },
];

describe("segmentRequestParser", () => {
  describe("getSegmentEndpointType", () => {
    it.each([
      ["https://api.segment.io/v1/t", "track"],
      ["https://api.segment.io/v1/track", "track"],
      ["https://analytics.ledger.com/v1/t", "track"],
      ["https://api.segment.com/v1/p", "page"],
      ["https://api.segment.io/v1/page", "page"],
      ["https://api.segment.io/v1/b", "batch"],
      ["https://api.segment.com/v1/batch", "batch"],
    ])("recognizes %s as %s", (url, expected) => {
      expect(getSegmentEndpointType(url)).toBe(expected);
    });

    it.each([
      "https://api.segment.io/v1/i",
      "https://cdn.segment.com/analytics.js",
      "https://example.com/api/orders",
      "not-a-url",
    ])("returns null for %s", url => {
      expect(getSegmentEndpointType(url)).toBeNull();
    });
  });

  describe("parseSegmentUploadData", () => {
    it("parses a track payload", () => {
      const events = parseSegmentUploadData(
        "https://api.segment.io/v1/t",
        toUploadData({
          event: "Swap Clicked",
          properties: { provider: "changelly", amount: 100 },
          timestamp: "2026-01-01T10:00:00.000Z",
        }),
        "swap-live-app",
      );

      expect(events).toEqual([
        {
          eventName: "Swap Clicked",
          eventProperties: { provider: "changelly", amount: 100 },
          manifestId: "swap-live-app",
          timestamp: Date.parse("2026-01-01T10:00:00.000Z"),
        },
      ]);
    });

    it("parses a page payload", () => {
      const events = parseSegmentUploadData(
        "https://api.segment.io/v1/p",
        toUploadData({
          name: "Swap Quote",
          properties: { currency: "BTC" },
          timestamp: "2026-01-01T10:00:00.000Z",
        }),
        "swap-live-app",
      );

      expect(events).toEqual([
        {
          eventName: "Page Swap Quote",
          eventProperties: { currency: "BTC" },
          manifestId: "swap-live-app",
          timestamp: Date.parse("2026-01-01T10:00:00.000Z"),
        },
      ]);
    });

    it("parses a batch payload containing track, page, and identify items", () => {
      const events = parseSegmentUploadData(
        "https://api.segment.io/v1/b",
        toUploadData({
          batch: [
            { type: "identify", traits: { foo: "bar" } },
            {
              type: "track",
              event: "Button Clicked",
              properties: { button: "Confirm" },
              timestamp: "2026-01-01T10:00:00.000Z",
            },
            {
              type: "page",
              name: "Earn Dashboard",
              timestamp: "2026-01-01T10:01:00.000Z",
            },
          ],
        }),
        "earn",
      );

      expect(events).toEqual([
        {
          eventName: "Button Clicked",
          eventProperties: { button: "Confirm" },
          manifestId: "earn",
          timestamp: Date.parse("2026-01-01T10:00:00.000Z"),
        },
        {
          eventName: "Page Earn Dashboard",
          eventProperties: undefined,
          manifestId: "earn",
          timestamp: Date.parse("2026-01-01T10:01:00.000Z"),
        },
      ]);
    });

    it("returns empty array for malformed JSON or missing uploadData", () => {
      expect(
        parseSegmentUploadData("https://api.segment.io/v1/t", toUploadData("{bad-json"), "earn"),
      ).toEqual([]);
      expect(parseSegmentUploadData("https://api.segment.io/v1/t", undefined, "earn")).toEqual([]);
    });
  });
});
