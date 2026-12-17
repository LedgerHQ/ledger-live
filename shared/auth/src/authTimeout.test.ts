import { AuthTimeoutError } from "./errors";
import { AUTH_TIMEOUT_MS, withAuthTimeout, withChallengeTimeout } from "./authTimeout";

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

class InstanceReadingProvider {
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

function stalledFetch() {
  return jest.fn(
    (_input: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        if (init?.signal?.aborted) reject(new Error("aborted"));
        init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      }),
  );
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

  it("should return the token when the sign-in and the renewal end in time", async () => {
    const wrapped = withAuthTimeout(() => provider({ refresh: async () => TOKEN }));

    await expect(wrapped.authenticate({ challenge: "c" })).resolves.toBe(TOKEN);
    await expect(wrapped.refresh?.({ token: TOKEN })).resolves.toBe(TOKEN);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("should reject with AuthTimeoutError and warn when the renewal takes longer than the limit", async () => {
    const wrapped = withAuthTimeout(() => provider({ refresh: never }));
    const outcome = wrapped.refresh?.({ token: TOKEN }).then(
      () => "resolved",
      (error: unknown) => error,
    );

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toBeInstanceOf(AuthTimeoutError);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(
      `The token renewal took longer than ${AUTH_TIMEOUT_MS} ms`,
    );
  });

  it("should reject with AuthTimeoutError without a warning when the sign-in takes longer than the limit", async () => {
    const wrapped = withAuthTimeout(() => provider({ authenticate: never }));
    const outcome = wrapped.authenticate({ challenge: "c" }).then(
      () => "resolved",
      (error: unknown) => error,
    );

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toEqual(new AuthTimeoutError("sign-in", AUTH_TIMEOUT_MS));
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("should not reject before the limit when the renewal is still running", async () => {
    const wrapped = withAuthTimeout(() => provider({ refresh: never }));
    let settled = false;
    void wrapped.refresh?.({ token: TOKEN }).finally(() => {
      settled = true;
    });

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS - 1);

    expect(settled).toBe(false);
  });

  it("should reject with the provider's error when it fails in time", async () => {
    const error = new Error("refresh refused");
    const wrapped = withAuthTimeout(() => provider({ refresh: () => Promise.reject(error) }));

    await expect(wrapped.refresh?.({ token: TOKEN })).rejects.toBe(error);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("should keep the broker id and call each method on its provider when the provider is a class instance", async () => {
    const wrapped = withAuthTimeout(() => new InstanceReadingProvider());

    expect(wrapped.brokerId).toBe("lkrp");
    await expect(wrapped.authenticate({ challenge: "c" })).resolves.toBe(TOKEN);
    await expect(wrapped.refresh?.({ token: TOKEN })).resolves.toBe(TOKEN);
  });

  it("should create the provider again when a call times out, so the abandoned call changes nothing the next one uses", async () => {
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

  it("should reject with AuthTimeoutError, keep the provider and warn when creating it again throws", async () => {
    const refusal = new Error("provider refused");
    const stalled = provider({ authenticate: never });
    const createProvider = jest
      .fn<ReturnType<typeof provider>, []>()
      .mockReturnValueOnce(stalled)
      .mockImplementation(() => {
        throw refusal;
      });
    const wrapped = withAuthTimeout(createProvider);
    const outcome = wrapped.authenticate({ challenge: "c" }).then(
      () => "resolved",
      (error: unknown) => error,
    );

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toBeInstanceOf(AuthTimeoutError);
    expect(createProvider).toHaveBeenCalledTimes(2);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(
      "Could not create the identity provider again, keeping the timed-out one",
      refusal,
    );
    void wrapped.authenticate({ challenge: "c" }).catch(() => undefined);
    expect(stalled.authenticate).toHaveBeenCalledTimes(2);
  });

  it("should keep the newer provider when a call on the replaced one times out", async () => {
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

  it("should keep the provider when the calls end in time", async () => {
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

  it("should expose no renewal when the provider has none", () => {
    expect(withAuthTimeout(() => provider()).refresh).toBeUndefined();
  });
});

describe("withChallengeTimeout", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should reject with AuthTimeoutError when the request takes longer than the limit, whatever the fetch rejects with", async () => {
    const fetch = stalledFetch();
    const outcome = withChallengeTimeout(fetch)("https://keycloak/auth").then(
      () => "resolved",
      (error: unknown) => error,
    );

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toEqual(new AuthTimeoutError("Keycloak challenge", AUTH_TIMEOUT_MS));
  });

  it("should return the response and leave no timer when the request ends in time", async () => {
    const fetch = jest.fn(async () => new Response("ok", { status: 200 }));

    const response = await withChallengeTimeout(fetch)("https://keycloak/auth", {
      method: "GET",
    });

    await expect(response.text()).resolves.toBe("ok");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      "https://keycloak/auth",
      expect.objectContaining({ method: "GET", signal: expect.any(AbortSignal) }),
    );
    expect(jest.getTimerCount()).toBe(0);
  });

  it("should return an empty response when the request answers without a body", async () => {
    const fetch = jest.fn(async () => new Response(null, { status: 204 }));

    const response = await withChallengeTimeout(fetch)("https://keycloak/auth");

    expect(response.status).toBe(204);
    await expect(response.text()).resolves.toBe("");
  });

  it("should reject with AuthTimeoutError when the body stalls after the headers", async () => {
    const fetch = jest.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      const body = new ReadableStream({
        start(stream) {
          init?.signal?.addEventListener("abort", () => stream.error(new Error("aborted")));
        },
      });
      return new Response(body, { status: 200 });
    });
    const outcome = withChallengeTimeout(fetch)("https://keycloak/auth").then(
      () => "resolved",
      (error: unknown) => error,
    );

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toEqual(new AuthTimeoutError("Keycloak challenge", AUTH_TIMEOUT_MS));
  });

  it("should abort at once when the caller signal is already aborted", async () => {
    const fetch = stalledFetch();
    const caller = new AbortController();
    caller.abort();

    await expect(
      withChallengeTimeout(fetch)("https://keycloak/auth", { signal: caller.signal }),
    ).rejects.toEqual(new Error("aborted"));
  });

  it("should abort when the caller aborts", async () => {
    const fetch = stalledFetch();
    const caller = new AbortController();
    const outcome = withChallengeTimeout(fetch)("https://keycloak/auth", {
      signal: caller.signal,
    }).then(
      () => "resolved",
      (error: unknown) => error,
    );

    caller.abort();

    expect(await outcome).toEqual(new Error("aborted"));
  });

  it("should stop listening to the caller signal when the request ends", async () => {
    const fetch = jest.fn(async () => new Response("ok", { status: 200 }));
    const caller = new AbortController();
    const removeListener = jest.spyOn(caller.signal, "removeEventListener");

    await withChallengeTimeout(fetch)("https://keycloak/auth", { signal: caller.signal });

    expect(removeListener).toHaveBeenCalledTimes(1);
    expect(removeListener).toHaveBeenCalledWith("abort", expect.any(Function));
  });

  it("should abort when the caller aborts the signal of a Request", async () => {
    const fetch = stalledFetch();
    const caller = new AbortController();
    const outcome = withChallengeTimeout(fetch)(
      new Request("https://keycloak/auth", { signal: caller.signal }),
    ).then(
      () => "resolved",
      (error: unknown) => error,
    );

    caller.abort();

    expect(await outcome).toEqual(new Error("aborted"));
  });
});
