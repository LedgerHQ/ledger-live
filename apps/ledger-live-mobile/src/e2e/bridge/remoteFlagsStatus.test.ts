import { waitForRemoteFlagsStatus } from "./remoteFlagsStatus";

const CAP_MS = 10_000;

function fakeSource(initial: { ready: boolean; fetched: boolean }) {
  let { ready, fetched } = initial;
  const listeners = new Set<() => void>();
  const source = {
    isReady: () => ready,
    hasFetched: () => fetched,
    subscribe: jest.fn((listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }),
  };
  const notify = () => listeners.forEach(listener => listener());
  const settle = (didFetch: boolean) => {
    ready = true;
    fetched = didFetch;
    notify();
  };
  return { source, settle, notify, listenerCount: () => listeners.size };
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("waitForRemoteFlagsStatus", () => {
  it("reports fetched at once when the first fetch already succeeded", async () => {
    const { source } = fakeSource({ ready: true, fetched: true });

    await expect(waitForRemoteFlagsStatus(source, CAP_MS)).resolves.toBe("fetched");
    expect(source.subscribe).not.toHaveBeenCalled();
  });

  it("waits for the first fetch, then reports fetched", async () => {
    const { source, settle } = fakeSource({ ready: false, fetched: false });
    const status = waitForRemoteFlagsStatus(source, CAP_MS);

    settle(true);

    await expect(status).resolves.toBe("fetched");
  });

  it("reports failed when the first fetch settled without values", async () => {
    const { source, settle } = fakeSource({ ready: false, fetched: false });
    const status = waitForRemoteFlagsStatus(source, CAP_MS);

    settle(false);

    await expect(status).resolves.toBe("failed");
  });

  it("keeps waiting through store updates that come before the fetch settles", async () => {
    const { source, notify } = fakeSource({ ready: false, fetched: false });
    const onStatus = jest.fn();
    void waitForRemoteFlagsStatus(source, CAP_MS).then(onStatus);

    notify();
    await jest.advanceTimersByTimeAsync(CAP_MS - 1);

    expect(onStatus).not.toHaveBeenCalled();
  });

  it("reports pending when the first fetch has not settled by the cap", async () => {
    const { source } = fakeSource({ ready: false, fetched: false });
    const status = waitForRemoteFlagsStatus(source, CAP_MS);

    await jest.advanceTimersByTimeAsync(CAP_MS);

    await expect(status).resolves.toBe("pending");
  });

  it("stops listening and clears its timer once the fetch settles", async () => {
    const { source, settle, listenerCount } = fakeSource({ ready: false, fetched: false });
    const status = waitForRemoteFlagsStatus(source, CAP_MS);

    settle(true);
    await status;

    expect(listenerCount()).toBe(0);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("stops listening when the cap is reached", async () => {
    const { source, listenerCount } = fakeSource({ ready: false, fetched: false });
    const status = waitForRemoteFlagsStatus(source, CAP_MS);

    await jest.advanceTimersByTimeAsync(CAP_MS);
    await status;

    expect(listenerCount()).toBe(0);
  });
});
