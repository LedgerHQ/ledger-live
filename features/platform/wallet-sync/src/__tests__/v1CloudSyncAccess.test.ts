import { CloudSyncSDK } from "@shared/cloud-sync";
import { v1CloudSyncAuth, v1CloudSyncKey, type V1TrustchainSdk } from "../legacy/v1CloudSyncAccess";

// What Cloud Sync sent when it took the v1 trustchain and SDK, recorded with the same fake
// encryption (bytes reversed) and a token named after the auth policy.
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

describe("the v1 Cloud Sync key and auth", () => {
  const realFetch = globalThis.fetch;
  let requests: Record<string, unknown>[];

  beforeEach(() => {
    requests = [];
    let stored: { payload: string; version: number } | null = null;
    globalThis.fetch = jest.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
      const url = String(input);
      const headers = new Headers(init.headers);
      const method = init.method ?? "GET";
      const body = typeof init.body === "string" ? init.body : null;
      requests.push({
        method,
        url,
        authorization: headers.get("authorization"),
        contentType: headers.get("content-type"),
        body,
      });
      if (method === "POST" && body) {
        const version = Number(new URL(url).searchParams.get("version"));
        stored = { payload: (JSON.parse(body) as { payload: string }).payload, version };
        return Response.json({ status: "updated" });
      }
      if (method === "DELETE") return new Response(null, { status: 204 });
      return Response.json(
        stored
          ? { status: "out-of-sync", ...stored, date: "2026-12-01T00:00:00.000Z" }
          : { status: "no-data" },
      );
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it("makes Cloud Sync send the same requests as the v1 trustchain and SDK did", async () => {
    const { spies, trustchainSdk } = makeTrustchainSdk();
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
