import React, { type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { cleanup, renderHook, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { Provider } from "react-redux";
import { avatarApi } from "@domain/api-avatar";
import { lwIconsApiExtra } from "@shared/api-services";
import { useAvatarCatalogue } from "./catalogue";

const CDN_URL = "https://icons.test/cdn";
const MANIFEST_URL = `${CDN_URL}/Avatars/v1/manifest.json`;

const stores: ReturnType<typeof makeStore>[] = [];

function makeStore() {
  return configureStore({
    reducer: { [avatarApi.reducerPath]: avatarApi.reducer },
    middleware: gdm =>
      gdm({ thunk: { extraArgument: lwIconsApiExtra({ lwIconsCdnUrl: CDN_URL }) } }).concat(
        avatarApi.middleware,
      ),
  });
}

function makeWrapper() {
  const store = makeStore();
  stores.push(store);
  return ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
}

describe("useAvatarCatalogue", () => {
  const server = setupServer();

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  afterEach(async () => {
    server.resetHandlers();
    cleanup();
    for (const store of stores.splice(0)) {
      await Promise.all(store.dispatch(avatarApi.util.getRunningQueriesThunk()));
      store.dispatch(avatarApi.util.resetApiState());
    }
  });
  afterAll(() => {
    server.close();
  });

  it("is loading until the manifest arrives", () => {
    server.use(http.get(MANIFEST_URL, () => HttpResponse.json({ icons: [], colors: [] })));

    const { result } = renderHook(() => useAvatarCatalogue({ isEnabled: true }), {
      wrapper: makeWrapper(),
    });

    expect(result.current).toEqual({ status: "loading" });
  });

  it("does not request the manifest while it is disabled", async () => {
    const requested = jest.fn();
    server.use(
      http.get(MANIFEST_URL, () => {
        requested();
        return HttpResponse.json({ icons: [], colors: [] });
      }),
    );

    const { result } = renderHook(() => useAvatarCatalogue({ isEnabled: false }), {
      wrapper: makeWrapper(),
    });
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(result.current).toEqual({ status: "loading" });
    expect(requested).not.toHaveBeenCalled();
  });

  it("requests the manifest once it is enabled, then serves it from the cache", async () => {
    const requested = jest.fn();
    server.use(
      http.get(MANIFEST_URL, () => {
        requested();
        return HttpResponse.json({ icons: ["user"], colors: ["black"] });
      }),
    );
    const { result, rerender } = renderHook(
      ({ isEnabled }: { isEnabled: boolean }) => useAvatarCatalogue({ isEnabled }),
      { wrapper: makeWrapper(), initialProps: { isEnabled: false } },
    );

    rerender({ isEnabled: true });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    rerender({ isEnabled: false });
    rerender({ isEnabled: true });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(requested).toHaveBeenCalledTimes(1);
  });

  it("lists the ids of the manifest, the default one first", async () => {
    server.use(
      http.get(MANIFEST_URL, () =>
        HttpResponse.json({
          icons: ["basketball", "beer", "user"],
          colors: ["blue", "black", "yellow"],
        }),
      ),
    );

    const { result } = renderHook(() => useAvatarCatalogue({ isEnabled: true }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current).toEqual({
      status: "ready",
      catalogue: {
        icons: ["user", "basketball", "beer"],
        colors: ["black", "blue", "yellow"],
      },
    });
  });

  it("keeps the order of the manifest when it does not list the default ids", async () => {
    server.use(
      http.get(MANIFEST_URL, () => HttpResponse.json({ icons: ["beer", "dog"], colors: ["blue"] })),
    );

    const { result } = renderHook(() => useAvatarCatalogue({ isEnabled: true }), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current).toMatchObject({
      catalogue: { icons: ["beer", "dog"], colors: ["blue"] },
    });
  });

  it("reports an error, and loads the manifest again on retry", async () => {
    server.use(http.get(MANIFEST_URL, () => new HttpResponse(null, { status: 503 })));
    const { result } = renderHook(() => useAvatarCatalogue({ isEnabled: true }), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.status).toBe("error"));

    server.use(
      http.get(MANIFEST_URL, () => HttpResponse.json({ icons: ["user"], colors: ["black"] })),
    );
    if (result.current.status === "error") result.current.retry();

    await waitFor(() => expect(result.current.status).toBe("ready"));
  });
});
