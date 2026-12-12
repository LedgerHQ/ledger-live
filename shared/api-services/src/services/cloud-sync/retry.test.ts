import { shouldRetryCloudSyncRequest } from "./retry";

describe("shouldRetryCloudSyncRequest", () => {
  it("retries a query whatever the failure", () => {
    expect(shouldRetryCloudSyncRequest("query", 1)).toBe(true);
  });

  it("stops after 3 retries", () => {
    expect(shouldRetryCloudSyncRequest("query", 3)).toBe(true);
    expect(shouldRetryCloudSyncRequest("query", 4)).toBe(false);
  });

  it("never retries a mutation", () => {
    expect(shouldRetryCloudSyncRequest("mutation", 1)).toBe(false);
  });
});
