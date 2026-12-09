import { AuthTimeoutError } from "./errors";
import { AUTH_TIMEOUT_MS, withAuthTimeout, withFetchTimeout } from "./authTimeout";

const TOKEN = { accessToken: "token", tokenType: "Bearer" };
const never = () => new Promise<typeof TOKEN>(() => undefined);

function provider({
  authenticate = async () => TOKEN,
  refresh,
}: {
  authenticate?: () => Promise<typeof TOKEN>;
  refresh?: () => Promise<typeof TOKEN>;
} = {}) {
  return {
    brokerId: "lkrp",
    authenticate: jest.fn((_request: { challenge: string }) => authenticate()),
    ...(refresh && { refresh: jest.fn((_request: { token: typeof TOKEN }) => refresh()) }),
  };
}

/** Like LkrpIdentityProvider: its methods read the instance. */
class SessionProvider {
  readonly brokerId = "lkrp";
  private readonly session = TOKEN;
  async authenticate(_request: { challenge: string }) {
    return this.session;
  }
  async refresh(_request: { token: typeof TOKEN }) {
    return this.session;
  }
}

const sessionToken = (session: string) => ({ accessToken: session, tokenType: "Bearer" });

/** Like LkrpIdentityProvider: a sign-in or renewal writes the session the next renewal reads. */
class StatefulProvider {
  readonly brokerId = "lkrp";
  private session = "none";
  finishStalledRenewal: (() => void) | undefined;
  private readonly stallFirstRenewal: boolean;

  constructor({ stallFirstRenewal }: { stallFirstRenewal: boolean }) {
    this.stallFirstRenewal = stallFirstRenewal;
  }

  async authenticate(_request: { challenge: string }) {
    this.session = "signed-in";
    return sessionToken(this.session);
  }

  async refresh(_request: { token: typeof TOKEN }) {
    if (this.stallFirstRenewal && this.finishStalledRenewal === undefined) {
      await new Promise<void>(resolve => {
        this.finishStalledRenewal = () => {
          this.session = "abandoned";
          resolve();
        };
      });
    }
    return sessionToken(this.session);
  }
}

describe("withAuthTimeout", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("should return the token of a sign-in and a renewal that end in time", async () => {
    const wrapped = withAuthTimeout(() => provider({ refresh: async () => TOKEN }));

    await expect(wrapped.authenticate({ challenge: "c" })).resolves.toBe(TOKEN);
    await expect(wrapped.refresh?.({ token: TOKEN })).resolves.toBe(TOKEN);
    expect(jest.getTimerCount()).toBe(0);
  });

  it.each([
    [
      "renewal",
      (wrapped: ReturnType<typeof withAuthTimeout>) => wrapped.refresh?.({ token: TOKEN }),
    ],
    [
      "sign-in",
      (wrapped: ReturnType<typeof withAuthTimeout>) => wrapped.authenticate({ challenge: "c" }),
    ],
  ])("should fail a %s that takes longer than the limit, and warn", async (step, call) => {
    const wrapped = withAuthTimeout(() => provider({ authenticate: never, refresh: never }));
    const outcome = call(wrapped)?.then(
      () => "resolved",
      (error: unknown) => error,
    );

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toBeInstanceOf(AuthTimeoutError);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(step));
  });

  it("should not fail a renewal just under the limit", async () => {
    const wrapped = withAuthTimeout(() => provider({ refresh: never }), 1_000);
    let settled = false;
    void wrapped.refresh?.({ token: TOKEN }).finally(() => {
      settled = true;
    });

    await jest.advanceTimersByTimeAsync(999);

    expect(settled).toBe(false);
  });

  it("should pass the provider's own error on", async () => {
    const error = new Error("refresh refused");
    const wrapped = withAuthTimeout(() => provider({ refresh: () => Promise.reject(error) }));

    await expect(wrapped.refresh?.({ token: TOKEN })).rejects.toBe(error);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("should keep the broker and call methods that read their provider", async () => {
    const wrapped = withAuthTimeout(() => new SessionProvider());

    expect(wrapped.brokerId).toBe("lkrp");
    await expect(wrapped.authenticate({ challenge: "c" })).resolves.toBe(TOKEN);
    await expect(wrapped.refresh?.({ token: TOKEN })).resolves.toBe(TOKEN);
  });

  it("should create the provider again after a timeout, so the abandoned call changes nothing the next one uses", async () => {
    const created: StatefulProvider[] = [];
    const wrapped = withAuthTimeout(() => {
      const instance = new StatefulProvider({ stallFirstRenewal: created.length === 0 });
      created.push(instance);
      return instance;
    });
    const renewal = wrapped.refresh?.({ token: TOKEN }).then(
      () => "resolved",
      (error: unknown) => error,
    );
    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);
    expect(await renewal).toBeInstanceOf(AuthTimeoutError);

    await wrapped.authenticate({ challenge: "c" });
    created[0].finishStalledRenewal?.();
    await jest.advanceTimersByTimeAsync(0);

    await expect(wrapped.refresh?.({ token: TOKEN })).resolves.toEqual(sessionToken("signed-in"));
    expect(created).toHaveLength(2);
  });

  it("should keep the provider a later call signed in with when an older call times out", async () => {
    const stalled = provider({ authenticate: never, refresh: never });
    const fresh = new StatefulProvider({ stallFirstRenewal: false });
    const createProvider = jest
      .fn<StatefulProvider | ReturnType<typeof provider>, []>()
      .mockReturnValueOnce(stalled)
      .mockReturnValue(fresh);
    const wrapped = withAuthTimeout(createProvider);
    void wrapped.refresh?.({ token: TOKEN }).catch(() => undefined);
    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS / 2);
    void wrapped.authenticate({ challenge: "c" }).catch(() => undefined);
    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS / 2);

    await wrapped.authenticate({ challenge: "c" });
    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS / 2);

    expect(createProvider).toHaveBeenCalledTimes(2);
    await expect(wrapped.refresh?.({ token: TOKEN })).resolves.toEqual(sessionToken("signed-in"));
  });

  it("should keep the provider after a call that ends in time", async () => {
    const createProvider = jest.fn(() => provider({ refresh: async () => TOKEN }));
    const wrapped = withAuthTimeout(createProvider);

    await wrapped.authenticate({ challenge: "c" });
    await wrapped.refresh?.({ token: TOKEN });

    expect(createProvider).toHaveBeenCalledTimes(1);
  });

  it("should refuse a renewal when the provider created after a timeout has none", async () => {
    const createProvider = jest
      .fn<ReturnType<typeof provider>, []>()
      .mockReturnValueOnce(provider({ authenticate: never, refresh: never }))
      .mockReturnValue(provider());
    const wrapped = withAuthTimeout(createProvider);
    void wrapped.authenticate({ challenge: "c" }).catch(() => undefined);
    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    await expect(wrapped.refresh?.({ token: TOKEN })).rejects.toThrow("no renewal");
  });

  it("should add no renewal to a provider without one", () => {
    expect(withAuthTimeout(() => provider()).refresh).toBeUndefined();
  });
});

describe("withFetchTimeout", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  /** A fetch that answers only when aborted, like one stalled on the network. */
  function stalledFetch() {
    return jest.fn(
      (_input: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          if (init?.signal?.aborted) reject(new Error("aborted"));
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
  }

  it("should abort a request that takes longer than the limit, and warn", async () => {
    const fetch = stalledFetch();
    const outcome = withFetchTimeout(fetch)("https://keycloak/auth").then(
      () => "resolved",
      (error: unknown) => error,
    );

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toEqual(new Error("aborted"));
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("Keycloak challenge"));
  });

  it("should return the response of a request that ends in time, and leave no timer", async () => {
    const fetch = jest.fn(async () => new Response("ok", { status: 200 }));

    const response = await withFetchTimeout(fetch)("https://keycloak/auth", { method: "GET" });

    await expect(response.text()).resolves.toBe("ok");
    expect(fetch).toHaveBeenCalledWith(
      "https://keycloak/auth",
      expect.objectContaining({ method: "GET", signal: expect.any(AbortSignal) }),
    );
    expect(jest.getTimerCount()).toBe(0);
  });

  it("should abort a response whose body stalls after the headers", async () => {
    const fetch = jest.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const body = new ReadableStream({
        start(stream) {
          init?.signal?.addEventListener("abort", () => stream.error(new Error("aborted")));
        },
      });
      return new Response(body, { status: 200 });
    });
    const outcome = withFetchTimeout(fetch)("https://keycloak/auth").then(
      () => "resolved",
      (error: unknown) => error,
    );

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toEqual(new Error("aborted"));
  });

  it("should abort at once for a caller signal that is already aborted", async () => {
    const fetch = stalledFetch();
    const caller = new AbortController();
    caller.abort();

    await expect(
      withFetchTimeout(fetch)("https://keycloak/auth", { signal: caller.signal }),
    ).rejects.toEqual(new Error("aborted"));
  });

  it("should still abort when the caller aborts", async () => {
    const fetch = stalledFetch();
    const caller = new AbortController();
    const outcome = withFetchTimeout(fetch)("https://keycloak/auth", {
      signal: caller.signal,
    }).then(
      () => "resolved",
      (error: unknown) => error,
    );

    caller.abort();

    expect(await outcome).toEqual(new Error("aborted"));
  });
});
