import { createServer, type Server, type ServerResponse } from "node:http";
import { HttpResponse, delay, http, passthrough } from "msw";
import { setupServer, type SetupServerApi } from "msw/node";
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

const outcomeOf = (call: Promise<unknown> | undefined) =>
  call?.then(
    () => "resolved",
    (error: unknown) => error,
  );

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
    const outcome = outcomeOf(wrapped.refresh?.({ token: TOKEN }));

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toBeInstanceOf(AuthTimeoutError);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(
      `The token renewal took longer than ${AUTH_TIMEOUT_MS} ms`,
    );
  });

  it("should reject with AuthTimeoutError without a warning when the sign-in takes longer than the limit", async () => {
    const wrapped = withAuthTimeout(() => provider({ authenticate: never }));
    const outcome = outcomeOf(wrapped.authenticate({ challenge: "c" }));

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
    const renewal = outcomeOf(wrapped.refresh?.({ token: TOKEN }));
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
    const outcome = outcomeOf(wrapped.authenticate({ challenge: "c" }));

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

async function listenAndStallAfterHeaders(localServer: Server): Promise<string> {
  localServer.on("request", (_request, response: ServerResponse) => {
    response.writeHead(200).write("{");
  });
  await new Promise<void>(resolve => localServer.listen(0, "127.0.0.1", resolve));
  const address = localServer.address();
  if (typeof address !== "object" || address === null) throw new Error("The server has no port");
  return `http://127.0.0.1:${address.port}/`;
}

describe("withChallengeTimeout", () => {
  const CHALLENGE_URL = "https://keycloak.example/auth";
  const TIMEOUT_ERROR = new AuthTimeoutError("Keycloak challenge", AUTH_TIMEOUT_MS);
  const challenge = jest.fn<Response, [{ request: Request }]>();
  const server: SetupServerApi = setupServer(http.get(CHALLENGE_URL, challenge));
  // MSW never aborts the body of a mocked response.
  let localServer: Server;
  const boundedFetch = withChallengeTimeout((input, init) => fetch(input, init));

  const stallChallenge = () => server.use(http.get(CHALLENGE_URL, () => delay("infinite")));

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });

  beforeEach(() => {
    localServer = createServer();
    server.resetHandlers();
    challenge.mockReset().mockImplementation(() => HttpResponse.text("ok"));
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
  });

  afterEach(() => {
    localServer.closeAllConnections();
    localServer.close();
    jest.useRealTimers();
  });

  afterAll(() => {
    server.close();
  });

  it("should reject with AuthTimeoutError when the request takes longer than the limit", async () => {
    stallChallenge();
    const outcome = outcomeOf(boundedFetch(CHALLENGE_URL));

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toEqual(TIMEOUT_ERROR);
  });

  it("should reject with AuthTimeoutError when the fetch drops the abort reason, as in React Native", async () => {
    stallChallenge();
    const fetchDroppingAbortReason = withChallengeTimeout((input, init) =>
      fetch(input, init).catch(() => {
        throw new DOMException("Aborted", "AbortError");
      }),
    );
    const outcome = outcomeOf(fetchDroppingAbortReason(CHALLENGE_URL));

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toEqual(TIMEOUT_ERROR);
  });

  it("should reject with AuthTimeoutError when the body stalls after the headers", async () => {
    const url = await listenAndStallAfterHeaders(localServer);
    server.use(http.get(url, () => passthrough()));
    let headersArrived!: () => void;
    const headers = new Promise<void>(resolve => {
      headersArrived = resolve;
    });
    const fetchReportingHeaders = withChallengeTimeout(async (input, init) => {
      const response = await fetch(input, init);
      headersArrived();
      return response;
    });
    const outcome = outcomeOf(fetchReportingHeaders(url));
    await headers;

    await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

    expect(await outcome).toEqual(TIMEOUT_ERROR);
  });

  it("should return the response and leave no timer when the request ends in time", async () => {
    challenge.mockImplementation(() =>
      HttpResponse.text("created", { status: 201, headers: { "x-realm": "ledger" } }),
    );

    const response = await boundedFetch(CHALLENGE_URL, { headers: { accept: "text/plain" } });

    expect(response.status).toBe(201);
    expect(response.headers.get("x-realm")).toBe("ledger");
    await expect(response.text()).resolves.toBe("created");
    expect(challenge.mock.calls[0][0].request.headers.get("accept")).toBe("text/plain");
    expect(jest.getTimerCount()).toBe(0);
  });

  it("should return an empty response when the request answers without a body", async () => {
    challenge.mockImplementation(() => new HttpResponse(null, { status: 204 }));

    const response = await boundedFetch(CHALLENGE_URL);

    expect(response.status).toBe(204);
    await expect(response.text()).resolves.toBe("");
  });

  it("should abort at once when the caller signal is already aborted", async () => {
    const reason = new Error("caller left");

    await expect(boundedFetch(CHALLENGE_URL, { signal: AbortSignal.abort(reason) })).rejects.toBe(
      reason,
    );
  });

  it.each([
    ["the signal of the options", (signal: AbortSignal) => boundedFetch(CHALLENGE_URL, { signal })],
    [
      "the signal of a Request",
      (signal: AbortSignal) => boundedFetch(new Request(CHALLENGE_URL, { signal })),
    ],
  ])("should abort when the caller aborts %s", async (_source, send) => {
    stallChallenge();
    const reason = new Error("caller left");
    const caller = new AbortController();
    const outcome = outcomeOf(send(caller.signal));

    caller.abort(reason);

    expect(await outcome).toBe(reason);
  });

  it("should stop listening to the caller signal when the request ends", async () => {
    const caller = new AbortController();
    const removeListener = jest.spyOn(caller.signal, "removeEventListener");

    await boundedFetch(CHALLENGE_URL, { signal: caller.signal });

    expect(removeListener).toHaveBeenCalledTimes(1);
    expect(removeListener).toHaveBeenCalledWith("abort", expect.any(Function));
  });
});
