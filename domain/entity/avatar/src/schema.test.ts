import { DEFAULT_AVATAR_COLOR_ID, DEFAULT_AVATAR_ICON_ID } from "./constants";
import {
  AvatarCatalogueSchema,
  AvatarDistantSchema,
  AvatarStateSchema,
  isAvatarColorId,
  defaultAvatarCatalogue,
  isAvatarIconId,
  resolveAvatar,
} from "./schema";

describe("AvatarStateSchema", () => {
  it("accepts a stored avatar", () => {
    expect(AvatarStateSchema.parse({ icon: "beer", color: "yellow" })).toEqual({
      icon: "beer",
      color: "yellow",
    });
  });

  it("keeps icon and colour ids it does not know", () => {
    expect(AvatarStateSchema.parse({ icon: "robot", color: "pink" })).toEqual({
      icon: "robot",
      color: "pink",
    });
  });

  it.each([
    ["a missing icon", { color: "yellow" }],
    ["a missing colour", { icon: "beer" }],
    ["a non-string icon", { icon: 1, color: "yellow" }],
    ["a non-string colour", { icon: "beer", color: null }],
  ])("rejects %s", (_name, value) => {
    expect(AvatarStateSchema.safeParse(value).success).toBe(false);
  });
});

describe("AvatarDistantSchema", () => {
  it("accepts a full avatar", () => {
    expect(AvatarDistantSchema.parse({ icon: "beer", color: "yellow" })).toEqual({
      icon: "beer",
      color: "yellow",
    });
  });

  it.each([
    ["an empty object", {}],
    ["an icon alone", { icon: "beer" }],
    ["a colour alone", { color: "yellow" }],
  ])("accepts %s", (_name, value) => {
    expect(AvatarDistantSchema.parse(value)).toEqual(value);
  });

  it("keeps icon and colour ids it does not know", () => {
    expect(AvatarDistantSchema.parse({ icon: "robot", color: "pink" })).toEqual({
      icon: "robot",
      color: "pink",
    });
  });

  it.each([
    ["a non-string icon", { icon: 1 }],
    ["a non-string colour", { color: false }],
  ])("rejects %s", (_name, value) => {
    expect(AvatarDistantSchema.safeParse(value).success).toBe(false);
  });
});

describe("AvatarCatalogueSchema", () => {
  it("accepts the manifest of the CDN", () => {
    const manifest = { icons: ["user", "robot"], colors: ["black", "pink"] };

    expect(AvatarCatalogueSchema.parse(manifest)).toEqual(manifest);
  });

  it.each([
    ["a missing icons list", { colors: ["black"] }],
    ["a missing colors list", { icons: ["user"] }],
    ["a non-string id", { icons: [1], colors: ["black"] }],
  ])("rejects %s", (_name, value) => {
    expect(AvatarCatalogueSchema.safeParse(value).success).toBe(false);
  });

  it("keeps extra fields out of the parsed catalogue", () => {
    expect(AvatarCatalogueSchema.parse({ icons: ["user"], colors: ["black"], version: 2 })).toEqual(
      { icons: ["user"], colors: ["black"] },
    );
  });
});

describe("resolveAvatar", () => {
  it("keeps known ids", () => {
    expect(resolveAvatar({ icon: "beer", color: "yellow" })).toEqual({
      icon: "beer",
      color: "yellow",
    });
  });

  it("is the default avatar when none was chosen", () => {
    expect(resolveAvatar(null)).toEqual({
      icon: DEFAULT_AVATAR_ICON_ID,
      color: DEFAULT_AVATAR_COLOR_ID,
    });
  });

  it("falls back to the default icon for an unknown icon", () => {
    expect(resolveAvatar({ icon: "robot", color: "yellow" })).toEqual({
      icon: DEFAULT_AVATAR_ICON_ID,
      color: "yellow",
    });
  });

  it("falls back to the default colour for an unknown colour", () => {
    expect(resolveAvatar({ icon: "beer", color: "pink" })).toEqual({
      icon: "beer",
      color: DEFAULT_AVATAR_COLOR_ID,
    });
  });
});

describe("resolveAvatar with a fetched catalogue", () => {
  const catalogue = { icons: ["user", "robot"], colors: ["black", "pink"] };

  it("keeps ids only the fetched catalogue knows", () => {
    expect(resolveAvatar({ icon: "robot", color: "pink" }, catalogue)).toEqual({
      icon: "robot",
      color: "pink",
    });
  });

  it("falls back for ids the fetched catalogue dropped", () => {
    expect(resolveAvatar({ icon: "beer", color: "yellow" }, catalogue)).toEqual({
      icon: DEFAULT_AVATAR_ICON_ID,
      color: DEFAULT_AVATAR_COLOR_ID,
    });
  });
});

describe("avatar id guards", () => {
  it("bundles every icon and colour the CDN served at release", () => {
    expect(defaultAvatarCatalogue.icons).toHaveLength(13);
    expect(defaultAvatarCatalogue.colors).toHaveLength(6);
  });

  it("knows the icons and colours of the CDN", () => {
    expect(isAvatarIconId("hammer")).toBe(true);
    expect(isAvatarColorId("white")).toBe(true);
  });

  it("rejects ids the CDN does not serve", () => {
    expect(isAvatarIconId("robot")).toBe(false);
    expect(isAvatarColorId("pink")).toBe(false);
  });

  it("checks against the catalogue it is given", () => {
    const catalogue = { icons: ["robot"], colors: ["pink"] };

    expect(isAvatarIconId("robot", catalogue)).toBe(true);
    expect(isAvatarColorId("pink", catalogue)).toBe(true);
    expect(isAvatarIconId("hammer", catalogue)).toBe(false);
  });
});
