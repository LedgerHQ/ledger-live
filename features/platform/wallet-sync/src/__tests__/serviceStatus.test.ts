import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { fetchCloudSyncServiceStatus } from "../cloudSync/serviceStatus";

const BASE = "http://cloudsync.status";
const statusEndpoint = jest.fn<Response, []>();
const server = setupServer(http.get(`${BASE}/_info`, () => statusEndpoint()));

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  statusEndpoint.mockReset();
});

describe("fetchCloudSyncServiceStatus", () => {
  it("should resolve with the name and version of the backend", async () => {
    statusEndpoint.mockImplementation(() =>
      HttpResponse.json({ name: "cloud-sync", version: "1.0.0" }),
    );

    await expect(fetchCloudSyncServiceStatus(BASE)).resolves.toEqual({
      name: "cloud-sync",
      version: "1.0.0",
    });
  });

  it("should reject when the backend answers with an HTTP error", async () => {
    statusEndpoint.mockImplementation(() => new HttpResponse(null, { status: 503 }));

    await expect(fetchCloudSyncServiceStatus(BASE)).rejects.toThrow("HTTP 503");
  });
});
