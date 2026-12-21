import React, { type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react-native";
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

function renderToggled(initialIsEnabled: boolean) {
  return renderHook(({ isEnabled }: { isEnabled: boolean }) => useAvatarCatalogue({ isEnabled }), {
    wrapper: makeWrapper(),
    initialProps: { isEnabled: initialIsEnabled },
  });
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

  describe("when it is toggled", () => {
    const manifestEndpoint = jest.fn<Response, []>();

    beforeEach(() => {
      manifestEndpoint
        .mockReset()
        .mockImplementation(() => HttpResponse.json({ icons: ["user"], colors: ["black"] }));
      server.use(http.get(MANIFEST_URL, manifestEndpoint));
    });

    it("should send no request and stay loading while disabled", async () => {
      const { result } = renderToggled(false);
      await act(() => new Promise(resolve => setTimeout(resolve, 100)));

      expect(result.current).toEqual({ status: "loading" });
      expect(manifestEndpoint).not.toHaveBeenCalled();
    });

    it("should send one request when it gets enabled", async () => {
      const { result, rerender } = renderToggled(false);

      rerender({ isEnabled: true });

      await waitFor(() => expect(result.current.status).toBe("ready"));
      expect(manifestEndpoint).toHaveBeenCalledTimes(1);
    });

    it("should serve the cached manifest at once when it gets enabled again", async () => {
      const { result, rerender } = renderToggled(true);
      await waitFor(() => expect(result.current.status).toBe("ready"));

      rerender({ isEnabled: false });
      rerender({ isEnabled: true });

      expect(result.current.status).toBe("ready");
      expect(manifestEndpoint).toHaveBeenCalledTimes(1);
    });
  });

  it("is loading until the manifest arrives", () => {
    server.use(http.get(MANIFEST_URL, () => HttpResponse.json({ icons: [], colors: [] })));

    const { result } = renderHook(() => useAvatarCatalogue({ isEnabled: true }), {
      wrapper: makeWrapper(),
    });

    expect(result.current).toEqual({ status: "loading" });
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
