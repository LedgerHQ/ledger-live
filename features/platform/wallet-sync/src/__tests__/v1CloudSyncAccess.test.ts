import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { CloudSyncSDK } from "@shared/cloud-sync";
import { v1CloudSyncAuth, v1CloudSyncKey, type V1TrustchainSdk } from "../legacy/v1CloudSyncAccess";

const BASE = "http://cloudsync.v1";
const QUERY = "path=m%2F0%27%2F16%27%2F0%27&id=root-id";
const V1_REQUESTS = [
  {
    method: "POST",
    url: `${BASE}/atomic/v1/live?version=1&${QUERY}`,
    authorization: "Bearer token-default",
    contentType: "application/json",
    body: '{"payload":"7AVhNQAFqlfJyc1IylKyVU0pzEsqVquceA=="}',
  },
  {
    method: "GET",
    url: `${BASE}/atomic/v1/live?${QUERY}&version=0`,
    authorization: "Bearer token-default",
    contentType: null,
    body: null,
  },
  {
    method: "DELETE",
    url: `${BASE}/atomic/v1/live?${QUERY}`,
    authorization: "Bearer token-default",
    contentType: null,
    body: null,
  },
];

const trustchain = {
  rootId: "root-id",
  walletSyncEncryptionKey: "unused",
  applicationPath: "m/0'/16'/0'",
};
const memberCredentials = { pubkey: "pub", privatekey: "priv" };

function reverse(bytes: Uint8Array): Uint8Array {
  return Uint8Array.from(bytes).reverse();
}

function makeTrustchainSdk() {
  const spies = {
    withAuth: jest.fn(
      async <T>(
        _trustchain: unknown,
        _memberCredentials: unknown,
        job: (jwt: { accessToken: string }) => Promise<T>,
        policy?: string,
      ) => job({ accessToken: `token-${policy ?? "default"}` }),
    ),
    encryptUserData: jest.fn(async (_trustchain: unknown, data: Uint8Array) => reverse(data)),
    decryptUserData: jest.fn(async (_trustchain: unknown, data: Uint8Array) => reverse(data)),
  };
  return { spies, trustchainSdk: spies as unknown as V1TrustchainSdk };
}

type RecordedRequest = Readonly<{
  method: string;
  url: string;
  authorization: string | null;
  contentType: string | null;
  body: string | null;
}>;

const requests: RecordedRequest[] = [];
let stored: { payload: string; version: number } | null = null;

async function record(request: Request): Promise<void> {
  requests.push({
    method: request.method,
    url: request.url,
    authorization: request.headers.get("authorization"),
    contentType: request.headers.get("content-type"),
    body: request.method === "POST" ? await request.clone().text() : null,
  });
}

const server = setupServer(
  http.get(`${BASE}/atomic/v1/:slug`, async ({ request }) => {
    await record(request);
    if (!stored) return HttpResponse.json({ status: "no-data" });
    return HttpResponse.json({
      status: "out-of-sync",
      ...stored,
      date: "2026-12-01T00:00:00.000Z",
    });
  }),
  http.post(`${BASE}/atomic/v1/:slug`, async ({ request }) => {
    await record(request);
    const { payload } = (await request.clone().json()) as { payload: string };
    stored = { payload, version: Number(new URL(request.url).searchParams.get("version")) };
    return HttpResponse.json({ status: "updated" });
  }),
  http.delete(`${BASE}/atomic/v1/:slug`, async ({ request }) => {
    await record(request);
    stored = null;
    return new HttpResponse(null, { status: 204 });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  requests.length = 0;
  stored = null;
});

describe("the v1 Cloud Sync key and auth", () => {
  it("makes Cloud Sync send the same requests as the v1 trustchain and SDK did", async () => {
    const { trustchainSdk } = makeTrustchainSdk();
    const key = v1CloudSyncKey(trustchainSdk, trustchain);
    const auth = v1CloudSyncAuth(trustchainSdk, trustchain, memberCredentials);
    let version = 0;
    const cloudSync = new CloudSyncSDK<{ value: string }>({
      apiBaseUrl: BASE,
      slug: "live",
      getCurrentVersion: () => version,
      saveNewUpdate: async event => {
        if (event.type !== "deleted-data") version = event.version;
      },
    });

    await cloudSync.push(key, auth, { value: "hello" });
    version = 0;
    await cloudSync.pull(key, auth);
    await cloudSync.destroy(key, auth);

    expect(requests).toEqual(V1_REQUESTS);
  });

  it("encrypts, decrypts and authenticates through the v1 SDK on the trustchain and member", async () => {
    const { spies, trustchainSdk } = makeTrustchainSdk();
    const key = v1CloudSyncKey(trustchainSdk, trustchain);
    const auth = v1CloudSyncAuth(trustchainSdk, trustchain, memberCredentials);
    const bytes = new Uint8Array([1, 2, 3]);
    const job = jest.fn(async () => "done");

    await key.encrypt(bytes);
    await key.decrypt(bytes);
    await auth.withAuth(job, "refresh");

    expect(spies.encryptUserData).toHaveBeenCalledWith(trustchain, bytes);
    expect(spies.decryptUserData).toHaveBeenCalledWith(trustchain, bytes);
    expect(spies.withAuth).toHaveBeenCalledWith(trustchain, memberCredentials, job, "refresh");
  });
});
