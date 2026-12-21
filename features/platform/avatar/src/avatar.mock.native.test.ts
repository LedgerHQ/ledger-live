import { configureStore } from "@reduxjs/toolkit";
import { setupServer } from "msw/node";
import { avatarApi } from "@domain/api-avatar";
import { lwIconsApiExtra } from "@shared/api-services";
import { avatarCatalogueMock, avatarManifestHandlers } from "./avatar.mock";
import { LW_ICONS_CDN_URL } from "./urls";

describe("avatarManifestHandlers", () => {
  const server = setupServer(...avatarManifestHandlers);

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  afterAll(() => {
    server.close();
  });

  it("answers the manifest request of the catalogue endpoint", async () => {
    const store = configureStore({
      reducer: { [avatarApi.reducerPath]: avatarApi.reducer },
      middleware: gdm =>
        gdm({
          thunk: { extraArgument: lwIconsApiExtra({ lwIconsCdnUrl: LW_ICONS_CDN_URL }) },
        }).concat(avatarApi.middleware),
    });

    const result = await store.dispatch(avatarApi.endpoints.getAvatarCatalogue.initiate());

    expect(result.data).toEqual(avatarCatalogueMock);
  });

  it("lists the default icon and colour", () => {
    expect(avatarCatalogueMock.icons).toContain("user");
    expect(avatarCatalogueMock.colors).toContain("black");
  });
});
