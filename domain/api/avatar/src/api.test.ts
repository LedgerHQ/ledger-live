import { configureStore } from "@reduxjs/toolkit";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { lwIconsApi, lwIconsApiExtra } from "@shared/api-services";
import { avatarApi } from "./api";

const CDN_URL = "https://lw-icons.test/cdn";
const manifest = { icons: ["user", "star", "rocket"], colors: ["black", "blue"] };

const manifestHandler = jest.fn();
const server = setupServer(http.get(`${CDN_URL}/Avatars/v1/manifest.json`, manifestHandler));

function makeStore() {
  return configureStore({
    reducer: { [lwIconsApi.reducerPath]: lwIconsApi.reducer },
    middleware: gdm =>
      gdm({ thunk: { extraArgument: lwIconsApiExtra({ lwIconsCdnUrl: CDN_URL }) } }).concat(
        lwIconsApi.middleware,
      ),
  });
}

async function fetchCatalogue() {
  const store = makeStore();
  return store.dispatch(avatarApi.endpoints.getAvatarCatalogue.initiate());
}

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
});

beforeEach(() => {
  manifestHandler.mockReset().mockImplementation(() => HttpResponse.json(manifest));
});

afterAll(() => {
  server.close();
});

describe("getAvatarCatalogue", () => {
  it("answers with the manifest of the CDN", async () => {
    const result = await fetchCatalogue();

    expect(result.data).toEqual(manifest);
    expect(manifestHandler).toHaveBeenCalledTimes(1);
  });

  it("keeps ids the app does not know", async () => {
    const withUnknownIds = { icons: [...manifest.icons, "brand-new-icon"], colors: ["magenta"] };
    manifestHandler.mockImplementation(() => HttpResponse.json(withUnknownIds));

    const result = await fetchCatalogue();

    expect(result.data).toEqual(withUnknownIds);
  });

  it("ends in a query error when the manifest has the wrong shape", async () => {
    manifestHandler.mockImplementation(() => HttpResponse.json({ icons: "user", colors: [] }));

    const result = await fetchCatalogue();

    expect(result.data).toBeUndefined();
    expect(result.error).toMatchObject({ status: "CUSTOM_ERROR" });
  });

  it("ends in a query error on an HTTP error", async () => {
    manifestHandler.mockImplementation(() => HttpResponse.json({}, { status: 500 }));

    const result = await fetchCatalogue();

    expect(result.data).toBeUndefined();
    expect(result.error).toMatchObject({ status: 500 });
  });

  it("ends in a query error when the network fails", async () => {
    manifestHandler.mockImplementation(() => HttpResponse.error());

    const result = await fetchCatalogue();

    expect(result.data).toBeUndefined();
    expect(result.error).toMatchObject({ status: "FETCH_ERROR" });
  });
});
