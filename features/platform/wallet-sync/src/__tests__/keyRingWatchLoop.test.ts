import { HttpResponse, http } from "msw";
import { Observable, throwError } from "rxjs";
import { setupServer } from "msw/node";
import { z } from "zod";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { makeCipher } from "@shared/cloud-sync";
import type { CloudSyncDataManager } from "@shared/cloud-sync-module";
import {
  KeyRingMemberRemovedError,
  KeyRingNetworkError,
  KeyRingOutdatedError,
  type KeyRingRotationHandler,
  type KeyRingStream,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { createKeyRingCloudSync } from "../cloudSync/keyRingCloudSync";
import { makeLocalIncrementalUpdate, makeSaveNewUpdate } from "../incrementalUpdates";
import {
  createRotationReencryption,
  registerRotationReencryption,
} from "../cloudSync/rotationReencryption";
import type { KeyRingWatchConfig } from "../cloudSync/keyRingWatchConfig";
import { createKeyRingWatchLoop } from "../internals/keyRingWatchLoop";

const API = "https://cloud-sync.test";
const URL = `${API}/atomic/v1/live`;
const schema = z.object({ value: z.string() });
type Doc = z.infer<typeof schema>;
type Local = { value: string };
type State = { local: Local; distant: { data: Doc | null; version: number } };

// Encryption is the key ring's job: an identity cipher keeps the payload readable here.
const cipher = makeCipher<Doc>({
  rootId: "root-id",
  path: "m/0'/16'/0'",
  encrypt: async data => data,
  decrypt: async data => data,
});

const ROOT_ID = KeyRingTreeIdSchema.parse("root-id");

function fakeStream(ref = { treeId: ROOT_ID, streamPath: "m/0'/16'/0'" }) {
  const stream: KeyRingStream = {
    ref,
    withAuth: jest.fn(async job => job({ accessToken: `token-${ref.streamPath}` })),
    encrypt: jest.fn(async data => data),
    decrypt: jest.fn(async data => data),
  };
  return stream;
}

const walletsync: CloudSyncDataManager<Local, string, typeof schema> = {
  schema,
  diffLocalToDistant: (local, latest) => ({
    hasChanges: local.value !== latest?.value,
    nextState: { value: local.value },
  }),
  resolveIncrementalUpdate: async (local, latest, incoming) =>
    incoming && incoming.value !== latest?.value && incoming.value !== local.value
      ? { hasChanges: true, update: incoming.value }
      : { hasChanges: false },
  applyUpdate: (_local, update) => ({ value: update }),
};

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function setup(initial: State) {
  let state = initial;
  const getState = () => state;
  const dispatched: unknown[] = [];
  const saveUpdate = jest.fn(async (data: Doc | null, version: number, local: Local | null) => {
    dispatched.push({ data, version, local });
    state = { local: local ?? state.local, distant: { data, version } };
  });
  const cloudSync = createKeyRingCloudSync<Doc>({
    apiBaseUrl: API,
    slug: "live",
    getCurrentVersion: () => getState().distant.version,
    saveNewUpdate: makeSaveNewUpdate({
      walletsync,
      getState,
      latestDistantStateSelector: s => s.distant.data,
      latestDistantVersionSelector: s => s.distant.version,
      localStateSelector: s => s.local,
      saveUpdate,
    }),
  });
  const onRefreshNeeded = jest.fn(async () => undefined);
  const onError = jest.fn();
  const stream = fakeStream();
  const cycleDone = new Promise<void>(resolve => {
    const handle = createKeyRingWatchLoop({
      walletsync,
      cloudSync,
      stream,
      watchConfig: { initialTimeout: 1 },
      getState,
      localStateSelector: s => s.local,
      latestDistantStateSelector: s => s.distant.data,
      localIncrementUpdate: makeLocalIncrementalUpdate({
        walletsync,
        getState,
        latestWalletStateSelector: s => s.distant,
        localStateSelector: s => s.local,
        saveUpdate,
      }),
      onRefreshNeeded,
      onError,
      setVisualPending: pending => {
        if (pending) return;
        handle.unsubscribe();
        resolve();
      },
    });
  });
  return { cycleDone, getState, dispatched, onRefreshNeeded, onError, stream };
}

describe("createKeyRingWatchLoop", () => {
  it("pulls a remote update on the key ring stream and stores it", async () => {
    const payload = await cipher.encrypt({ value: "remote" });
    const requests: Request[] = [];
    server.use(
      http.get(URL, ({ request }) => {
        requests.push(request);
        return HttpResponse.json({ status: "out-of-sync", version: 2, payload, date: "now" });
      }),
    );
    const { cycleDone, getState, dispatched, stream } = setup({
      local: { value: "local" },
      distant: { data: { value: "local" }, version: 1 },
    });

    await cycleDone;

    const url = new globalThis.URL(requests[0].url);
    expect(url.searchParams.get("id")).toBe("root-id");
    expect(url.searchParams.get("path")).toBe("m/0'/16'/0'");
    expect(requests[0].headers.get("Authorization")).toBe("Bearer token-m/0'/16'/0'");
    expect(stream.decrypt).toHaveBeenCalled();
    expect(dispatched[0]).toEqual({
      data: { value: "remote" },
      version: 2,
      local: { value: "remote" },
    });
    expect(getState().local).toEqual({ value: "remote" });
  });

  it("pushes a local change encrypted on the key ring stream", async () => {
    const posted: { version: string | null; payload: string }[] = [];
    server.use(
      http.get(URL, () => HttpResponse.json({ status: "up-to-date" })),
      http.post(URL, async ({ request }) => {
        const body = z.object({ payload: z.string() }).parse(await request.json());
        posted.push({
          version: new globalThis.URL(request.url).searchParams.get("version"),
          payload: body.payload,
        });
        return HttpResponse.json({ status: "updated" });
      }),
    );
    const { cycleDone, dispatched, stream } = setup({
      local: { value: "edited" },
      distant: { data: { value: "old" }, version: 1 },
    });

    await cycleDone;

    expect(posted).toHaveLength(1);
    expect(posted[0].version).toBe("2");
    expect(await cipher.decrypt(posted[0].payload)).toEqual({ value: "edited" });
    expect(stream.encrypt).toHaveBeenCalled();
    expect(dispatched).toEqual([{ data: { value: "edited" }, version: 2, local: null }]);
  });

  it("asks for a refresh when the data is gone under a known version", async () => {
    server.use(http.get(URL, () => HttpResponse.json({ status: "no-data" })));
    const { cycleDone, onRefreshNeeded, onError } = setup({
      local: { value: "local" },
      distant: { data: { value: "local" }, version: 3 },
    });

    await cycleDone;

    expect(onRefreshNeeded).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it("reports any other error", async () => {
    server.use(http.get(URL, () => HttpResponse.json({ message: "down" }, { status: 503 })));
    const { cycleDone, onRefreshNeeded, onError } = setup({
      local: { value: "local" },
      distant: { data: null, version: 0 },
    });

    await cycleDone;

    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ name: "CloudSyncHttpError" }));
    expect(onRefreshNeeded).not.toHaveBeenCalled();
  });
});

describe("a loop that stops with a response in flight", () => {
  function inFlightSetup() {
    let state: State = {
      local: { value: "local" },
      distant: { data: { value: "local" }, version: 1 },
    };
    const getState = () => state;
    const saveUpdate = jest.fn(async (data: Doc | null, version: number, local: Local | null) => {
      state = { local: local ?? state.local, distant: { data, version } };
    });
    const cloudSync = createKeyRingCloudSync<Doc>({
      apiBaseUrl: API,
      slug: "live",
      getCurrentVersion: () => getState().distant.version,
      saveNewUpdate: makeSaveNewUpdate({
        walletsync,
        getState,
        latestDistantStateSelector: s => s.distant.data,
        latestDistantVersionSelector: s => s.distant.version,
        localStateSelector: s => s.local,
        saveUpdate,
      }),
    });
    return { cloudSync, getState, saveUpdate };
  }

  function holdResponse(
    response: () => Promise<Response> | Response,
    method: "get" | "post" = "get",
  ) {
    const arrived: { release: () => void; requested: Promise<void> } = {
      release: () => undefined,
      requested: Promise.resolve(),
    };
    const released = new Promise<void>(resolve => {
      arrived.release = resolve;
    });
    arrived.requested = new Promise<void>(resolve => {
      server.use(
        http[method](URL, async () => {
          resolve();
          await released;
          return response();
        }),
      );
    });
    return arrived;
  }

  it("does not save the document a pull returns after the stop", async () => {
    const payload = await cipher.encrypt({ value: "old document" });
    const held = holdResponse(() =>
      HttpResponse.json({ status: "out-of-sync", version: 9, payload, date: "now" }),
    );
    const { cloudSync, getState, saveUpdate } = inFlightSetup();
    const pull = jest.spyOn(cloudSync, "pull");
    const onError = jest.fn();
    const loop = createKeyRingWatchLoop({
      walletsync,
      cloudSync,
      stream: fakeStream(),
      watchConfig: { initialTimeout: 1 },
      getState,
      localStateSelector: s => s.local,
      latestDistantStateSelector: s => s.distant.data,
      localIncrementUpdate: makeLocalIncrementalUpdate({
        walletsync,
        getState,
        latestWalletStateSelector: s => s.distant,
        localStateSelector: s => s.local,
        saveUpdate,
      }),
      onRefreshNeeded: async () => undefined,
      onError,
    });

    await held.requested;
    loop.unsubscribe();
    held.release();
    await pull.mock.results[0].value;

    expect(saveUpdate).not.toHaveBeenCalled();
    expect(getState().distant).toEqual({ data: { value: "local" }, version: 1 });
    expect(onError).not.toHaveBeenCalled();
  });

  it("does not save the document a push uploads after the stop", async () => {
    const held = holdResponse(() => HttpResponse.json({ status: "updated" }), "post");
    const { cloudSync, getState, saveUpdate } = inFlightSetup();
    const controller = new AbortController();

    const push = cloudSync.push(fakeStream(), { value: "edited" }, { signal: controller.signal });
    await held.requested;
    controller.abort();
    held.release();
    await push;

    expect(saveUpdate).not.toHaveBeenCalled();
    expect(getState().distant.version).toBe(1);
  });

  it("still saves the response of a call that was not stopped", async () => {
    const payload = await cipher.encrypt({ value: "remote" });
    server.use(
      http.get(URL, () =>
        HttpResponse.json({ status: "out-of-sync", version: 2, payload, date: "now" }),
      ),
    );
    const { cloudSync, getState } = inFlightSetup();

    await cloudSync.pull(fakeStream(), { signal: new AbortController().signal });

    expect(getState().distant).toEqual({ data: { value: "remote" }, version: 2 });
  });

  it("keeps the signal of the call in flight when a second call is rejected as locked", async () => {
    const payload = await cipher.encrypt({ value: "remote" });
    const held = holdResponse(() =>
      HttpResponse.json({ status: "out-of-sync", version: 2, payload, date: "now" }),
    );
    const { cloudSync, getState } = inFlightSetup();
    const firstCall = new AbortController();
    const secondCall = new AbortController();
    secondCall.abort();

    const first = cloudSync.pull(fakeStream(), { signal: firstCall.signal });
    await held.requested;
    await expect(cloudSync.pull(fakeStream(), { signal: secondCall.signal })).rejects.toThrow(
      "locked",
    );
    held.release();
    await first;

    expect(getState().distant).toEqual({ data: { value: "remote" }, version: 2 });
  });
});

describe("the notification stream of a loop", () => {
  function notifiedSetup(
    notifications: Observable<number>,
    watchConfig: KeyRingWatchConfig = { initialTimeout: 60000 },
  ) {
    const cloudSync = {
      pull: jest.fn(async () => undefined),
      push: jest.fn(async () => undefined),
      destroy: jest.fn(async () => undefined),
      listenNotifications: jest.fn(() => notifications),
    };
    const onError = jest.fn();
    const onRefreshNeeded = jest.fn(async () => undefined);
    const loop = createKeyRingWatchLoop({
      walletsync,
      cloudSync,
      stream: fakeStream(),
      watchConfig: { ...watchConfig, notificationsEnabled: true },
      getState: () => ({ value: "local" }),
      localStateSelector: state => state,
      latestDistantStateSelector: () => ({ value: "local" }),
      localIncrementUpdate: async () => undefined,
      onRefreshNeeded,
      onError,
    });
    return { loop, onError, onRefreshNeeded, cloudSync };
  }

  it("reports its error to onError", () => {
    const failure = new KeyRingNetworkError();
    const { loop, onError } = notifiedSetup(throwError(() => failure));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(failure);
    loop.unsubscribe();
  });

  it("reports an error that comes later, once", async () => {
    const failure = new KeyRingNetworkError();
    const { loop, onError } = notifiedSetup(
      new Observable<number>(subscriber => {
        setTimeout(() => subscriber.error(failure), 1);
      }),
    );
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(failure);
    loop.unsubscribe();
  });

  it.each([
    ["a removal", new KeyRingMemberRemovedError()],
    ["an outdated key", new KeyRingOutdatedError()],
  ])("asks for a refresh on %s, as a cycle does", (_label, failure) => {
    const { loop, onError, onRefreshNeeded } = notifiedSetup(throwError(() => failure));
    expect(onRefreshNeeded).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    loop.unsubscribe();
  });

  it("starts the refresh a notification asks for only once the cycle in flight ended", async () => {
    const { loop, onRefreshNeeded, cloudSync } = notifiedSetup(
      new Observable<number>(subscriber => {
        subscriber.next(1);
        subscriber.error(new KeyRingOutdatedError());
      }),
    );
    try {
      expect(cloudSync.pull).toHaveBeenCalledTimes(1);
      expect(onRefreshNeeded).not.toHaveBeenCalled();

      await new Promise(resolve => setTimeout(resolve, 5));
      expect(onRefreshNeeded).toHaveBeenCalledTimes(1);
    } finally {
      loop.unsubscribe();
    }
  });

  it("keeps polling after the notification stream fails", async () => {
    jest.useFakeTimers();
    try {
      const { loop, cloudSync } = notifiedSetup(
        throwError(() => new KeyRingNetworkError()),
        {
          initialTimeout: 1,
          pollingInterval: 10,
        },
      );
      await jest.advanceTimersByTimeAsync(25);
      expect(cloudSync.pull).toHaveBeenCalledTimes(3);
      loop.unsubscribe();
    } finally {
      jest.useRealTimers();
    }
  });

  it("runs a cycle on each notification", async () => {
    const { loop, cloudSync } = notifiedSetup(
      new Observable<number>(subscriber => {
        subscriber.next(1);
      }),
    );
    await new Promise(resolve => setTimeout(resolve, 5));
    expect(cloudSync.pull).toHaveBeenCalledTimes(1);
    loop.unsubscribe();
  });
});

describe("createRotationReencryption", () => {
  it("deletes the data under the old stream, then uploads the current state under the new one", async () => {
    const calls: string[] = [];
    let uploaded = "";
    server.use(
      http.delete(URL, ({ request }) => {
        calls.push(
          `delete ${new globalThis.URL(request.url).searchParams.get("path")} ${request.headers.get("Authorization")}`,
        );
        return new HttpResponse(null, { status: 204 });
      }),
      http.post(URL, async ({ request }) => {
        calls.push(
          `upload ${new globalThis.URL(request.url).searchParams.get("path")} ${request.headers.get("Authorization")}`,
        );
        uploaded = z.object({ payload: z.string() }).parse(await request.json()).payload;
        return HttpResponse.json({ status: "updated" });
      }),
    );
    const previous = fakeStream({ treeId: ROOT_ID, streamPath: "old" });
    const next = fakeStream({ treeId: ROOT_ID, streamPath: "new" });
    const handler = createRotationReencryption({
      cloudSyncApiBaseUrl: API,
      getCurrentWSState: () => ({ data: { value: "current" }, version: 4 }),
    });

    const afterRotation = await handler(previous);
    expect(previous.withAuth).toHaveBeenCalledWith(expect.any(Function), "refresh");
    await afterRotation(next);

    expect(calls).toEqual(["delete old Bearer token-old", "upload new Bearer token-new"]);
    expect(next.encrypt).toHaveBeenCalled();
    expect(await cipher.decrypt(uploaded)).toEqual({ value: "current" });
  });
});

describe("registerRotationReencryption", () => {
  it("registers one re-encryption handler on the client lifecycle and returns its unregistration", async () => {
    const unregister = jest.fn();
    const onKeyRotation = jest.fn((_handler: KeyRingRotationHandler) => unregister);
    const client = fakeKeyRingClient({
      lifecycle: { onKeyRotation, subscribe: () => () => undefined },
    });
    server.use(
      http.delete(URL, () => new HttpResponse(null, { status: 204 })),
      http.post(URL, () => HttpResponse.json({ status: "updated" })),
    );

    const unregistration = registerRotationReencryption(client, {
      cloudSyncApiBaseUrl: API,
      getCurrentWSState: () => ({ data: { value: "current" }, version: 4 }),
    });

    expect(onKeyRotation).toHaveBeenCalledTimes(1);
    expect(unregistration).toBe(unregister);
    const previous = fakeStream({ treeId: ROOT_ID, streamPath: "old" });
    const next = fakeStream({ treeId: ROOT_ID, streamPath: "new" });
    await (
      await onKeyRotation.mock.calls[0][0](previous)
    )(next);
    expect(next.encrypt).toHaveBeenCalled();
  });
});
