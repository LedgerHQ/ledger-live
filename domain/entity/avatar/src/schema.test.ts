import { DEFAULT_AVATAR_COLOR_ID, DEFAULT_AVATAR_ICON_ID } from "./constants";
import {
  AvatarCatalogueSchema,
  AvatarDistantSchema,
  AvatarStateSchema,
  isAvatarColorId,
  isAvatarIconId,
  resolveAvatar,
} from "./schema";
import { mockAvatar } from "./schema.mock";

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

describe("avatar id brands", () => {
  it("does not let an icon id stand for a colour id", () => {
    const { icon, color } = mockAvatar();

    // @ts-expect-error an icon id is not a colour id
    const swappedColor: typeof color = icon;
    // @ts-expect-error a colour id is not an icon id
    const swappedIcon: typeof icon = color;

    expect([swappedColor, swappedIcon]).toEqual([icon, color]);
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
  const catalogue = { icons: ["user", "beer", "robot"], colors: ["black", "yellow", "pink"] };

  it("is the default avatar when none was chosen", () => {
    expect(resolveAvatar(null)).toEqual({
      icon: DEFAULT_AVATAR_ICON_ID,
      color: DEFAULT_AVATAR_COLOR_ID,
    });
    expect(resolveAvatar(null, catalogue)).toEqual(resolveAvatar(null));
  });

  it("keeps the stored ids until a catalogue is known", () => {
    expect(resolveAvatar(mockAvatar({ icon: "robot", color: "pink" }))).toEqual({
      icon: "robot",
      color: "pink",
    });
  });

  it("keeps ids the catalogue knows", () => {
    expect(resolveAvatar(mockAvatar({ icon: "robot", color: "pink" }), catalogue)).toEqual({
      icon: "robot",
      color: "pink",
    });
  });

  it("falls back to the default icon for an icon the catalogue does not know", () => {
    expect(resolveAvatar(mockAvatar({ icon: "hammer", color: "yellow" }), catalogue)).toEqual({
      icon: DEFAULT_AVATAR_ICON_ID,
      color: "yellow",
    });
  });

  it("falls back to the default colour for a colour the catalogue does not know", () => {
    expect(resolveAvatar(mockAvatar({ icon: "beer", color: "blue" }), catalogue)).toEqual({
      icon: "beer",
      color: DEFAULT_AVATAR_COLOR_ID,
    });
  });
});

describe("avatar id guards", () => {
  const catalogue = { icons: ["robot"], colors: ["pink"] };

  it("knows the ids of the catalogue", () => {
    expect(isAvatarIconId("robot", catalogue)).toBe(true);
    expect(isAvatarColorId("pink", catalogue)).toBe(true);
  });

  it("rejects ids the catalogue does not list", () => {
    expect(isAvatarIconId("hammer", catalogue)).toBe(false);
    expect(isAvatarColorId("white", catalogue)).toBe(false);
  });
});
