import axios from "axios";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { routeThroughFetch } from "./fetchRouting";

const server = setupServer(
  http.get("https://mocked.test/v1/answer", () => HttpResponse.json({ answer: 42 })),
);
const originalAdapter = axios.defaults.adapter;

beforeAll(() => server.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => {
  axios.defaults.adapter = originalAdapter;
});
afterAll(() => server.close());

describe("routeThroughFetch", () => {
  it("answers a request of a routed prefix through the fetch adapter", async () => {
    routeThroughFetch(["https://mocked.test/v1/"]);

    const response = await axios.get("https://mocked.test/v1/answer");

    expect(response.data).toEqual({ answer: 42 });
  });

  it("leaves every other request on the xhr adapter, which node does not have", async () => {
    routeThroughFetch(["https://mocked.test/v1/"]);

    await expect(axios.get("https://other.test/v1/answer")).rejects.toThrow(/xhr/);
  });
});
