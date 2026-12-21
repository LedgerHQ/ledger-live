import { setupServer } from "msw/node";
import { LW_ICONS_CDN_URL } from "./urls";
import { avatarCatalogueMock, avatarManifestHandlers } from "./avatar.mock";

describe("avatarManifestHandlers", () => {
  const server = setupServer(...avatarManifestHandlers);

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  afterAll(() => {
    server.close();
  });

  it("serves the mock catalogue at the manifest url of the CDN", async () => {
    const response = await fetch(`${LW_ICONS_CDN_URL}/Avatars/v1/manifest.json`);

    expect(await response.json()).toEqual(avatarCatalogueMock);
  });

  it("lists the default icon and colour", () => {
    expect(avatarCatalogueMock.icons).toContain("user");
    expect(avatarCatalogueMock.colors).toContain("black");
  });
});
