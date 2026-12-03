import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { CloudSyncHttpError } from "../api";
import { CloudSyncSDK, type UpdateEvent } from "../sdk";
import type { EncryptionKey } from "@shared/key-store";
import type { AuthCachePolicy, CloudSyncAuth, JWT } from "../../cloud-sync-types";

// The requests the v1 call shape sent, `(trustchain, memberCredentials)` with the v1 SDK, recorded
// before the port with the same fake encryption: the key and auth port must send the same ones.
const V1_REQUESTS = [
  {
    method: "POST",
    url: "http://cloudsync.requests/atomic/v1/accounts?version=1&path=m%2F0%27%2F16%27%2F0%27&id=root-id",
    authorization: "Bearer token-default",
    contentType: "application/json",
    body: '{"payload":"7AVhNQAFqlfJyc1IylKyVU0pzEsqVquceA=="}',
  },
  {
    method: "GET",
    url: "http://cloudsync.requests/atomic/v1/accounts?path=m%2F0%27%2F16%27%2F0%27&id=root-id&version=0",
    authorization: "Bearer token-default",
    contentType: null,
    body: null,
  },
  {
    method: "DELETE",
    url: "http://cloudsync.requests/atomic/v1/accounts?path=m%2F0%27%2F16%27%2F0%27&id=root-id",
    authorization: "Bearer token-default",
    contentType: null,
    body: null,
  },
];

const BASE = "http://cloudsync.requests";
const requests: RecordedRequest[] = [];
let stored: { payload: string; version: number } | null = null;
let acceptedToken: string | null = null;

const server = setupServer(
  http.get(`${BASE}/atomic/v1/:slug`, async ({ request }) => {
    const rejection = await recordOrReject(request);
    if (rejection) return rejection;
    if (!stored) return HttpResponse.json({ status: "no-data" });
    return HttpResponse.json({
      status: "out-of-sync",
      version: stored.version,
      payload: stored.payload,
      date: "2026-12-01T00:00:00.000Z",
    });
  }),
  http.post(`${BASE}/atomic/v1/:slug`, async ({ request }) => {
    const copy = request.clone();
    const rejection = await recordOrReject(request);
    if (rejection) return rejection;
    const { payload } = (await copy.json()) as { payload: string };
    stored = { payload, version: Number(new URL(copy.url).searchParams.get("version")) };
    return HttpResponse.json({ status: "updated" });
  }),
  http.delete(`${BASE}/atomic/v1/:slug`, async ({ request }) => {
    const rejection = await recordOrReject(request);
    if (rejection) return rejection;
    stored = null;
    return new HttpResponse(null, { status: 204 });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  requests.length = 0;
  stored = null;
  acceptedToken = null;
});

describe("CloudSyncSDK requests", () => {
  it("should send the same requests as the v1 call shape for a push, a pull and a destroy", async () => {
    const { sdk, events, resetVersion } = makeSdk();
    const auth = makeAuth();

    await sdk.push(REVERSING_KEY, auth, { value: "hello" });
    resetVersion();
    await sdk.pull(REVERSING_KEY, auth);
    await sdk.destroy(REVERSING_KEY, auth);

    expect(requests).toEqual(V1_REQUESTS);
    expect(events).toEqual([
      { type: "pushed-data", version: 1, data: { value: "hello" } },
      { type: "new-data", data: { value: "hello" }, version: 1 },
      { type: "deleted-data" },
    ]);
  });

  it("should retry once with a fresh token when the token has expired", async () => {
    acceptedToken = "fresh-token";
    const { sdk } = makeSdk();
    const auth = makeRenewingAuth(["expired-token", "fresh-token"]);

    await sdk.push(REVERSING_KEY, auth, { value: "hello" });

    expect(requests.map(({ authorization }) => authorization)).toEqual([
      "Bearer expired-token",
      "Bearer fresh-token",
    ]);
    expect(requests[1]).toEqual({ ...V1_REQUESTS[0], authorization: "Bearer fresh-token" });
  });
});

type RecordedRequest = Readonly<{
  method: string;
  url: string;
  authorization: string | null;
  contentType: string | null;
  body: string | null;
}>;

// Encryption that reverses the bytes: deterministic, and visible in the payload.
const REVERSING_KEY: EncryptionKey = {
  id: "root-id",
  path: "m/0'/16'/0'",
  encrypt: data => Promise.resolve(Uint8Array.from(data).reverse()),
  decrypt: data => Promise.resolve(Uint8Array.from(data).reverse()),
};

async function recordOrReject(request: Request): Promise<Response | null> {
  const authorization = request.headers.get("authorization");
  requests.push({
    method: request.method,
    url: request.url,
    authorization,
    contentType: request.headers.get("content-type"),
    body: request.method === "POST" ? await request.text() : null,
  });
  if (acceptedToken !== null && authorization !== `Bearer ${acceptedToken}`) {
    return HttpResponse.json({ message: "JWT expired" }, { status: 401 });
  }
  return null;
}

function makeSdk() {
  let version = 0;
  const events: UpdateEvent<{ value: string }>[] = [];
  const sdk = new CloudSyncSDK<{ value: string }>({
    apiBaseUrl: BASE,
    slug: "accounts",
    getCurrentVersion: () => version,
    saveNewUpdate: async event => {
      events.push(event);
      if (event.type !== "deleted-data") version = event.version;
    },
  });
  return {
    sdk,
    events,
    resetVersion: () => {
      version = 0;
    },
  };
}

// Hands a token named after the policy, as the v1 SDK fake of the recording did.
function makeAuth(): CloudSyncAuth {
  return {
    withAuth: (job, policy) => job({ accessToken: `token-${policy ?? "default"}` }),
  };
}

// Like the key ring's auth: on a 401, renews the token once and runs the job again.
function makeRenewingAuth(tokens: readonly string[]): CloudSyncAuth {
  let next = 0;
  function issue(): JWT {
    return { accessToken: tokens[Math.min(next++, tokens.length - 1)] };
  }
  return {
    async withAuth<T>(job: (jwt: JWT) => Promise<T>, _policy?: AuthCachePolicy): Promise<T> {
      try {
        return await job(issue());
      } catch (error) {
        if (!(error instanceof CloudSyncHttpError) || error.status !== 401) throw error;
        return job(issue());
      }
    },
  };
}
