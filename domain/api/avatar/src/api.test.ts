import { configureStore } from "@reduxjs/toolkit";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { lwIconsApi, lwIconsApiExtra } from "@shared/api-services";
import { avatarApi } from "./api";

const CDN_URL = "https://icons.test/cdn";
const MANIFEST_URL = `${CDN_URL}/Avatars/v1/manifest.json`;

const makeStore = () =>
  configureStore({
    reducer: { [lwIconsApi.reducerPath]: lwIconsApi.reducer },
    middleware: gdm =>
      gdm({ thunk: { extraArgument: lwIconsApiExtra({ lwIconsCdnUrl: CDN_URL }) } }).concat(
        lwIconsApi.middleware,
      ),
  });

const stores: ReturnType<typeof makeStore>[] = [];

const fetchCatalogue = () => {
  const store = makeStore();
  stores.push(store);
  return store.dispatch(avatarApi.endpoints.getAvatarCatalogue.initiate());
};

describe("getAvatarCatalogue", () => {
  const server = setupServer();

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  afterEach(async () => {
    server.resetHandlers();
    for (const store of stores.splice(0)) {
      await Promise.all(store.dispatch(avatarApi.util.getRunningQueriesThunk()));
      store.dispatch(avatarApi.util.resetApiState());
    }
  });
  afterAll(() => {
    server.close();
  });

  it("is injected into the lw-icons api", () => {
    expect(avatarApi).toBe(lwIconsApi);
  });

  it("reads the manifest of the CDN", async () => {
    const manifest = { icons: ["basketball", "user"], colors: ["black", "blue"] };
    server.use(http.get(MANIFEST_URL, () => HttpResponse.json(manifest)));

    const result = await fetchCatalogue();

    expect(result.data).toEqual(manifest);
  });

  it("keeps ids it does not know", async () => {
    const manifest = { icons: ["kite"], colors: ["pink"] };
    server.use(http.get(MANIFEST_URL, () => HttpResponse.json(manifest)));

    const result = await fetchCatalogue();

    expect(result.data).toEqual(manifest);
  });

  it("fails with a described error when the manifest has an unexpected shape", async () => {
    server.use(http.get(MANIFEST_URL, () => HttpResponse.json({ icons: "user" })));

    const result = await fetchCatalogue();

    expect(result.data).toBeUndefined();
    expect(result.error).toMatchObject({ status: "CUSTOM_ERROR" });
  });

  it("fails when the CDN answers with an error", async () => {
    server.use(http.get(MANIFEST_URL, () => new HttpResponse(null, { status: 503 })));

    const result = await fetchCatalogue();

    expect(result.error).toMatchObject({ status: 503 });
  });
});
