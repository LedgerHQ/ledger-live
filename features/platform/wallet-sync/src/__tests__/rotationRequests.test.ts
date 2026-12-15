import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { KeyRingStream } from "@features/platform-key-ring";
import { createRotationReencryption } from "../cloudSync/rotationReencryption";
import { trustchainLifecycle } from "../trustchainLifecycle";

// The requests of a rotation when Cloud Sync took the v1 trustchain and SDK, recorded before the
// port with the same fake encryption and tokens: both rotation entries must send the same ones.
const V1_ROTATION_REQUESTS = [
  {
    method: "DELETE",
    url: "http://cloudsync.rotation/atomic/v1/live?path=m%2F0%27%2F16%27%2F0%27&id=old-root",
    authorization: "Bearer token-old-root-refresh",
    contentType: null,
    body: null,
  },
  {
    method: "POST",
    url: "http://cloudsync.rotation/atomic/v1/live?version=7&path=m%2F0%27%2F16%27%2F1%27&id=new-root",
    authorization: "Bearer token-new-root-refresh",
    contentType: "application/json",
    body: '{"payload":"NAZAPQAFrYpUSlaKslYpK80vzk5MSlarnHg="}',
  },
];

const BASE = "http://cloudsync.rotation";
const OLD_TREE = {
  rootId: "old-root",
  applicationPath: "m/0'/16'/0'",
  walletSyncEncryptionKey: "o",
};
const NEW_TREE = {
  rootId: "new-root",
  applicationPath: "m/0'/16'/1'",
  walletSyncEncryptionKey: "n",
};
const WS_STATE = { data: { accounts: ["a"] }, version: 7 };

const requests: unknown[] = [];
const server = setupServer(
  http.delete(`${BASE}/atomic/v1/:slug`, async ({ request }) => {
    await record(request);
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(`${BASE}/atomic/v1/:slug`, async ({ request }) => {
    await record(request);
    return HttpResponse.json({ status: "updated" });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  requests.length = 0;
});

describe("rotation requests", () => {
  it("should send the v1 requests from the legacy trustchain lifecycle", async () => {
    const lifecycle = trustchainLifecycle({
      cloudSyncApiBaseUrl: BASE,
      getCurrentWSState: () => WS_STATE,
    });

    const finish = await lifecycle.onTrustchainRotation(V1_SDK, OLD_TREE, {
      pubkey: "pub",
      privatekey: "priv",
    });
    await finish(NEW_TREE);

    expect(requests).toEqual(V1_ROTATION_REQUESTS);
  });

  it("should send the v1 requests from the key ring rotation", async () => {
    const onKeyRotation = createRotationReencryption({
      cloudSyncApiBaseUrl: BASE,
      getCurrentWSState: () => WS_STATE,
    });

    const finish = await onKeyRotation(streamOf(OLD_TREE));
    await finish(streamOf(NEW_TREE));

    expect(requests).toEqual(V1_ROTATION_REQUESTS);
  });
});

// Encryption that reverses the bytes and tokens named after the tree and policy, as recorded.
function reverse(bytes: Uint8Array): Uint8Array {
  return Uint8Array.from(bytes).reverse();
}

const V1_SDK = {
  withAuth: <T>(
    trustchain: { rootId: string },
    _memberCredentials: unknown,
    job: (jwt: { accessToken: string }) => Promise<T>,
    policy?: string,
  ) => job({ accessToken: `token-${trustchain.rootId}-${policy ?? "default"}` }),
  encryptUserData: async (_trustchain: unknown, data: Uint8Array) => reverse(data),
  decryptUserData: async (_trustchain: unknown, data: Uint8Array) => reverse(data),
};

function streamOf(tree: typeof OLD_TREE): KeyRingStream {
  return {
    ref: { treeId: KeyRingTreeIdSchema.parse(tree.rootId), streamPath: tree.applicationPath },
    withAuth: (job, policy) => job({ accessToken: `token-${tree.rootId}-${policy ?? "default"}` }),
    encrypt: async data => reverse(data),
    decrypt: async data => reverse(data),
  };
}

async function record(request: Request) {
  requests.push({
    method: request.method,
    url: request.url,
    authorization: request.headers.get("authorization"),
    contentType: request.headers.get("content-type"),
    body: request.method === "POST" ? await request.text() : null,
  });
}
