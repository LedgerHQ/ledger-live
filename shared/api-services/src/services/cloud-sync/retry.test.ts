import { shouldRetryCloudSyncRequest } from "./retry";

const parsing = (originalStatus: number) =>
  ({
    status: "PARSING_ERROR",
    originalStatus,
    data: "<html></html>",
    error: "SyntaxError",
  }) as const;

describe("shouldRetryCloudSyncRequest", () => {
  it("retries a query that failed on the network or on the server", () => {
    expect(shouldRetryCloudSyncRequest({ status: "FETCH_ERROR", error: "x" }, "query", 1)).toBe(
      true,
    );
    expect(shouldRetryCloudSyncRequest({ status: 500, data: null }, "query", 1)).toBe(true);
    expect(shouldRetryCloudSyncRequest({ status: 503, data: null }, "query", 1)).toBe(true);
    expect(shouldRetryCloudSyncRequest(parsing(502), "query", 1)).toBe(true);
  });

  it("does not retry a client error or a non-JSON success", () => {
    expect(shouldRetryCloudSyncRequest({ status: 404, data: null }, "query", 1)).toBe(false);
    expect(shouldRetryCloudSyncRequest({ status: 429, data: null }, "query", 1)).toBe(false);
    expect(shouldRetryCloudSyncRequest(parsing(200), "query", 1)).toBe(false);
  });

  it("does not retry a timeout or a custom error", () => {
    expect(shouldRetryCloudSyncRequest({ status: "TIMEOUT_ERROR", error: "x" }, "query", 1)).toBe(
      false,
    );
    expect(shouldRetryCloudSyncRequest({ status: "CUSTOM_ERROR", error: "x" }, "query", 1)).toBe(
      false,
    );
  });

  it("stops after 3 retries", () => {
    expect(shouldRetryCloudSyncRequest({ status: 503, data: null }, "query", 3)).toBe(true);
    expect(shouldRetryCloudSyncRequest({ status: 503, data: null }, "query", 4)).toBe(false);
  });

  it("never retries a mutation", () => {
    expect(shouldRetryCloudSyncRequest({ status: 503, data: null }, "mutation", 1)).toBe(false);
  });
});
