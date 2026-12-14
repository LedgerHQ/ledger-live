import { delay, http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
  EXPLORER_PROBE_TIMEOUT_MS,
  getExplorerStatusTransport,
  setExplorerStatusTransport,
} from "./explorerStatusTransport";

const url = "https://explorer.example/api/v2/config/backend-version";
const defaultTransport = getExplorerStatusTransport();
const server = setupServer();

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
});

afterAll(() => {
  server.close();
});

describe("explorer status transport", () => {
  afterEach(() => {
    jest.useRealTimers();
    server.resetHandlers();
    setExplorerStatusTransport(defaultTransport);
  });

  it("returns the status of a GET request", async () => {
    server.use(http.get(url, () => new HttpResponse(null, { status: 403 })));

    await expect(defaultTransport(url)).resolves.toBe(403);
  });

  it("aborts the request once the timeout has elapsed", async () => {
    jest.useFakeTimers({ doNotFake: ["queueMicrotask", "nextTick", "setImmediate"] });
    server.use(
      http.get(url, async () => {
        await delay("infinite");
        return new HttpResponse(null, { status: 200 });
      }),
    );

    const outcome = defaultTransport(url).catch((error: unknown) => error);
    await jest.advanceTimersByTimeAsync(EXPLORER_PROBE_TIMEOUT_MS);

    expect(await outcome).toEqual(expect.objectContaining({ name: "AbortError" }));
  });

  it("replaces the default transport when another one is registered", () => {
    const registered = jest.fn();

    setExplorerStatusTransport(registered);

    expect(getExplorerStatusTransport()).toBe(registered);
  });
});
