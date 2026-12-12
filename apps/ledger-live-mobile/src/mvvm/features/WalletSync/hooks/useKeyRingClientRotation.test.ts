import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import { makeCipher } from "@shared/cloud-sync";
import { importState } from "@shared/feature-flags";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";
import type {
  KeyRingClient,
  KeyRingRotationHandler,
  KeyRingStream,
} from "@features/platform-key-ring";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useKeyRingClient } from "./useKeyRingClient";
import { http, HttpResponse, server } from "../../../../../__tests__/server";

const PRODUCTION = getWalletSyncEnvironmentParams("PROD");
const STAGING = getWalletSyncEnvironmentParams("STAGING");

// Each fake client keeps the rotation handlers registered on it, like the real lifecycle does.
const mockRotationHandlers = new Map<KeyRingClient, Set<KeyRingRotationHandler>>();
jest.mock("@features/platform-key-ring", () => {
  const { fakeKeyRingClient } = jest.requireActual("@features/platform-key-ring/testing");
  return {
    ...jest.requireActual("@features/platform-key-ring"),
    createKeyRingClient: jest.fn(() => {
      const handlers = new Set<KeyRingRotationHandler>();
      const client: KeyRingClient = fakeKeyRingClient({
        lifecycle: {
          onKeyRotation: (handler: KeyRingRotationHandler) => {
            handlers.add(handler);
            return () => handlers.delete(handler);
          },
          subscribe: () => () => undefined,
        },
      });
      mockRotationHandlers.set(client, handlers);
      return client;
    }),
  };
});
// The client is cached per module and rebuilt when the instance name changes: each test gets its
// own client, and so its own store.
let mockInstanceName = "";
jest.mock("./useInstanceName", () => ({ useInstanceName: () => mockInstanceName }));

const WS_STATE = { data: { accounts: ["a"] }, version: 7 };

function streamOf(rootId: string, streamPath: string): KeyRingStream {
  return {
    ref: { treeId: KeyRingTreeIdSchema.parse(rootId), streamPath },
    withAuth: job => job({ accessToken: `token-${rootId}` }),
    encrypt: async data => data,
    decrypt: async data => data,
  };
}

function renderClient(environment: "PROD" | "STAGING") {
  return renderHook(() => useKeyRingClient(), {
    overrideInitialState: withFlagOverrides({
      llmWalletSync: {
        enabled: true,
        params: { environment, watchConfig: {}, learnMoreLink: "" },
      },
    }),
  });
}

const NEW_STREAM = streamOf("new-root", "m/0'/16'/1'");

// `betweenPhases` runs once the old key is read and before the rotation completes.
async function rotate(client: KeyRingClient, betweenPhases: () => void = () => undefined) {
  const [onKeyRotation] = [...(mockRotationHandlers.get(client) ?? [])];
  const finish = await onKeyRotation(streamOf("old-root", "m/0'/16'/0'"));
  betweenPhases();
  await finish(NEW_STREAM);
}

function decryptUnderNewKey(payload: string): Promise<unknown> {
  return makeCipher({
    rootId: NEW_STREAM.ref.treeId,
    path: NEW_STREAM.ref.streamPath,
    encrypt: data => NEW_STREAM.encrypt(data),
    decrypt: data => NEW_STREAM.decrypt(data),
  }).decrypt(payload);
}

function recordCloudSyncRequests(baseUrl: string) {
  const requests: Array<{
    method: string;
    id: string | null;
    version: string | null;
    body: string | null;
  }> = [];
  async function record(request: Request) {
    requests.push({
      method: request.method,
      id: new URL(request.url).searchParams.get("id"),
      version: new URL(request.url).searchParams.get("version"),
      body: request.method === "POST" ? await request.text() : null,
    });
  }
  server.use(
    http.delete(`${baseUrl}/atomic/v1/:slug`, async ({ request }) => {
      await record(request);
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${baseUrl}/atomic/v1/:slug`, async ({ request }) => {
      await record(request);
      return HttpResponse.json({ status: "updated" });
    }),
  );
  return requests;
}

describe("useKeyRingClient rotation re-encryption", () => {
  let testCount = 0;
  beforeEach(() => {
    testCount += 1;
    mockInstanceName = `Mobile instance ${testCount}`;
    mockRotationHandlers.clear();
  });

  it("should delete the data under the old key and upload the current document under the new one when the key rotates", async () => {
    const requests = recordCloudSyncRequests(PRODUCTION.cloudSyncApiBaseUrl);
    const { result, store } = renderClient("PROD");
    act(() => {
      store.dispatch(walletSyncUpdate(WS_STATE));
    });

    await rotate(result.current);

    expect(requests.map(({ method, id }) => ({ method, id }))).toEqual([
      { method: "DELETE", id: "old-root" },
      { method: "POST", id: "new-root" },
    ]);
  });

  it("should register the re-encryption on the client of the flag's environment, and again on the one that replaces it", async () => {
    const productionRequests = recordCloudSyncRequests(PRODUCTION.cloudSyncApiBaseUrl);
    const stagingRequests = recordCloudSyncRequests(STAGING.cloudSyncApiBaseUrl);
    const { result, store } = renderClient("PROD");
    const productionClient = result.current;
    act(() => {
      store.dispatch(walletSyncUpdate(WS_STATE));
    });

    act(() => {
      const featureFlags = store.getState().featureFlags;
      const walletSync = featureFlags.resolved.llmWalletSync;
      const params = { environment: "STAGING" as const, watchConfig: {}, learnMoreLink: "" };
      store.dispatch(
        importState({
          ...featureFlags,
          resolved: { ...featureFlags.resolved, llmWalletSync: { ...walletSync, params } },
        }),
      );
    });
    const stagingClient = result.current;

    expect(stagingClient).not.toBe(productionClient);
    expect(mockRotationHandlers.get(productionClient)?.size).toBe(1);
    expect(mockRotationHandlers.get(stagingClient)?.size).toBe(1);

    await rotate(stagingClient);
    expect(stagingRequests.map(({ method }) => method)).toEqual(["DELETE", "POST"]);
    expect(productionRequests).toEqual([]);

    await rotate(productionClient);
    expect(productionRequests.map(({ method }) => method)).toEqual(["DELETE", "POST"]);
  });

  it("should upload the document saved when the rotation completes, not the one saved when it started", async () => {
    const requests = recordCloudSyncRequests(PRODUCTION.cloudSyncApiBaseUrl);
    const { result, store } = renderClient("PROD");
    const newerState = { data: { accounts: ["a", "b"] }, version: 8 };
    act(() => {
      store.dispatch(walletSyncUpdate(WS_STATE));
    });

    await rotate(result.current, () => {
      act(() => {
        store.dispatch(walletSyncUpdate(newerState));
      });
    });

    const upload = requests.find(({ method }) => method === "POST");
    expect(upload?.version).toBe("8");
    expect(await decryptUnderNewKey(JSON.parse(upload?.body ?? "{}").payload)).toEqual(
      newerState.data,
    );
  });

  it("should upload nothing when there is no saved document", async () => {
    const requests = recordCloudSyncRequests(PRODUCTION.cloudSyncApiBaseUrl);
    const { result } = renderClient("PROD");

    await rotate(result.current);

    expect(requests.map(({ method }) => method)).toEqual(["DELETE"]);
  });
});
