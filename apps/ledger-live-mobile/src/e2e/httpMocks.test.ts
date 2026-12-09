import { setupServer } from "msw/node";
import { buildHttpMockHandlers, parseHttpMockRules } from "./httpMocks";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const mock = (...rules: Parameters<typeof buildHttpMockHandlers>[0]) =>
  server.use(...buildHttpMockHandlers(rules));

describe("buildHttpMockHandlers", () => {
  it("answers a matching request with the rule's status and json", async () => {
    mock({ url: "https://mocked.test/v1/assets", status: 201, json: { assets: ["btc"] } });

    const response = await fetch("https://mocked.test/v1/assets");

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ assets: ["btc"] });
  });

  it("matches wildcard urls", async () => {
    mock({ url: "https://*.mocked.test/v1/assets", json: { ok: true } });

    const response = await fetch("https://eu.mocked.test/v1/assets");

    expect(await response.json()).toEqual({ ok: true });
  });

  it("only answers the rule's method", async () => {
    mock({ method: "POST", url: "https://mocked.test/v1/quote", status: 202 });

    expect((await fetch("https://mocked.test/v1/quote", { method: "POST" })).status).toBe(202);
  });

  it("answers an empty body when the rule has no json", async () => {
    mock({ url: "https://mocked.test/v1/empty", status: 204 });

    const response = await fetch("https://mocked.test/v1/empty");

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  it("fails the request like a dropped connection when networkError is set", async () => {
    mock({ url: "https://mocked.test/v1/down", networkError: true });

    await expect(fetch("https://mocked.test/v1/down")).rejects.toThrow(/fail/i);
  });

  it("holds the answer back for delayMs", async () => {
    jest.useRealTimers();
    mock({ url: "https://mocked.test/v1/slow", json: {}, delayMs: 150 });
    const start = Date.now();

    await fetch("https://mocked.test/v1/slow");

    expect(Date.now() - start).toBeGreaterThanOrEqual(140);
  });

  it("lets a request no rule matches reach the network", async () => {
    mock({ url: "https://mocked.test/v1/assets", json: {} });
    const unmatched = jest.fn();
    server.events.on("request:unhandled", unmatched);

    await expect(fetch("http://127.0.0.1:1/unmatched")).rejects.toThrow(/fail/i);

    expect(unmatched).toHaveBeenCalledTimes(1);
  });
});

describe("parseHttpMockRules", () => {
  it("returns well-formed rules untouched", () => {
    const rules = [{ url: "https://mocked.test/a", method: "GET" as const }];

    expect(parseHttpMockRules(rules)).toBe(rules);
  });

  it.each([
    ["a non-array", { url: "https://mocked.test/a" }],
    ["a rule without a url", [{ status: 200 }]],
    ["an unsupported method", [{ url: "https://mocked.test/a", method: "TRACE" }]],
  ])("rejects %s", (_label, value) => {
    expect(() => parseHttpMockRules(value)).toThrow(/httpMocks/);
  });
});
