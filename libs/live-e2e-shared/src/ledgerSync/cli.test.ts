import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { CloudSyncSDK } from "@shared/cloud-sync";
import { cloudSyncAccessOf } from "./cli";

// What the CLI sent when Cloud Sync took the v1 trustchain and SDK, recorded with the same fake
// encryption (bytes reversed) and a token named after the auth policy.
const BASE = "http://cloudsync.cli";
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

type RecordedRequest = {
  method: string;
  url: string;
  authorization: string | null;
  contentType: string | null;
  body: string | null;
};

const realFetch = globalThis.fetch;
let requests: RecordedRequest[] = [];

beforeEach(() => {
  requests = [];
  let stored: { payload: string; version: number } | null = null;
  globalThis.fetch = async (input: string | URL | Request, init: RequestInit = {}) => {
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
  };
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("cloudSyncAccessOf", () => {
  it("should make Cloud Sync send the same requests as the v1 trustchain and SDK", async () => {
    const reverse = (bytes: Uint8Array) => Uint8Array.from(bytes).reverse();
    const sdk = {
      withAuth: <T>(
        _trustchain: unknown,
        _memberCredentials: unknown,
        job: (jwt: { accessToken: string }) => Promise<T>,
        policy?: string,
      ) => job({ accessToken: `token-${policy ?? "default"}` }),
      encryptUserData: async (_trustchain: unknown, data: Uint8Array) => reverse(data),
      decryptUserData: async (_trustchain: unknown, data: Uint8Array) => reverse(data),
    };
    const { key, auth } = cloudSyncAccessOf(
      sdk,
      { rootId: "root-id", walletSyncEncryptionKey: "unused", applicationPath: "m/0'/16'/0'" },
      { pubkey: "pub", privatekey: "priv" },
    );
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

    assert.deepEqual(requests, V1_REQUESTS);
  });
});
