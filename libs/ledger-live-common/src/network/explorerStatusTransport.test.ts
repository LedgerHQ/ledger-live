import {
  EXPLORER_PROBE_TIMEOUT_MS,
  getExplorerStatusTransport,
  setExplorerStatusTransport,
} from "./explorerStatusTransport";

const url = "https://explorer.example/api/v2/config/backend-version";
const defaultTransport = getExplorerStatusTransport();

describe("explorer status transport", () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    setExplorerStatusTransport(defaultTransport);
  });

  it("returns only the status of a GET request that can be aborted", async () => {
    const fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 403 }));

    await expect(defaultTransport(url)).resolves.toBe(403);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      url,
      expect.objectContaining({ method: "GET", signal: expect.any(AbortSignal) }),
    );
  });

  it("aborts the request once the timeout has elapsed", async () => {
    jest.useFakeTimers();
    jest.spyOn(globalThis, "fetch").mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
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
