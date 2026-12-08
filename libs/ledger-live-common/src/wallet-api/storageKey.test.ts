import { liveAppStorageKey } from "./storageKey";

describe("liveAppStorageKey", () => {
  it("keeps a store id and key apart when a dash could join them", () => {
    expect(liveAppStorageKey("foo", "bar-baz")).not.toBe(liveAppStorageKey("foo-bar", "baz"));
  });

  it("keeps a store id and key apart when a colon could join them", () => {
    expect(liveAppStorageKey("foo", "bar:baz")).not.toBe(liveAppStorageKey("foo:bar", "baz"));
  });

  it("keeps an escaped colon apart from a literal one", () => {
    expect(liveAppStorageKey("foo%3Abar", "baz")).not.toBe(liveAppStorageKey("foo:bar", "baz"));
  });

  it("keeps a dot apart from its escaped form", () => {
    expect(liveAppStorageKey("app", "a.b")).not.toBe(liveAppStorageKey("app", "a%2Eb"));
  });

  it("builds a key with no dot, so electron-store does not split it into a path", () => {
    expect(liveAppStorageKey("my.app", "theme.mode")).toBe("liveapp:my%2Eapp:theme%2Emode");
  });

  it("builds a key no legacy key can equal, since every legacy key has a dash", () => {
    expect(liveAppStorageKey("foo", "bar-baz")).toBe("liveapp:foo:bar%2Dbaz");
    expect(liveAppStorageKey("foo", "bar-baz")).not.toBe("liveapp:foo:bar-baz");
  });

  it("builds a key no prototype property can match", () => {
    expect(liveAppStorageKey("__proto__", "constructor")).toBe("liveapp:__proto__:constructor");
  });
});
