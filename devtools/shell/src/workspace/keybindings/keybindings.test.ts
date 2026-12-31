import {
  KEYBINDINGS,
  formatKeybinding,
  isApplePlatform,
  matchesKeybinding,
  type Keybinding,
} from "./keybindings";

const press = (key: string, modifiers: Partial<KeyboardEventInit> = {}) =>
  new KeyboardEvent("keydown", { key, ...modifiers });

const onPlatform = (platform: string) =>
  jest.spyOn(window.navigator, "platform", "get").mockReturnValue(platform);

afterEach(() => jest.restoreAllMocks());

describe("matchesKeybinding", () => {
  const openSearch: Keybinding = KEYBINDINGS.openSearch;

  it("matches Cmd+K on Apple platforms", () => {
    onPlatform("MacIntel");
    expect(matchesKeybinding(press("k", { metaKey: true }), openSearch)).toBe(true);
  });

  it("ignores Ctrl+K on Apple platforms", () => {
    onPlatform("MacIntel");
    expect(matchesKeybinding(press("k", { ctrlKey: true }), openSearch)).toBe(false);
  });

  it("matches Ctrl+K elsewhere", () => {
    onPlatform("Win32");
    expect(matchesKeybinding(press("k", { ctrlKey: true }), openSearch)).toBe(true);
  });

  it("ignores Meta+K elsewhere", () => {
    onPlatform("Win32");
    expect(matchesKeybinding(press("k", { metaKey: true }), openSearch)).toBe(false);
  });

  it("matches the key whatever its case", () => {
    onPlatform("Win32");
    expect(matchesKeybinding(press("K", { ctrlKey: true }), openSearch)).toBe(true);
  });

  it("ignores the key without its modifier", () => {
    expect(matchesKeybinding(press("k"), openSearch)).toBe(false);
  });

  it("tells Enter from Shift+Enter", () => {
    expect(matchesKeybinding(press("Enter"), KEYBINDINGS.openSelectedResult)).toBe(true);
    expect(
      matchesKeybinding(press("Enter", { shiftKey: true }), KEYBINDINGS.openSelectedResult),
    ).toBe(false);
    expect(
      matchesKeybinding(press("Enter", { shiftKey: true }), KEYBINDINGS.openSelectedResultInSplit),
    ).toBe(true);
  });

  it("ignores a binding while Alt is held", () => {
    expect(
      matchesKeybinding(press("Enter", { altKey: true }), KEYBINDINGS.openSelectedResult),
    ).toBe(false);
  });
});

describe("formatKeybinding", () => {
  it("uses symbols on Apple platforms", () => {
    onPlatform("MacIntel");
    expect(formatKeybinding(KEYBINDINGS.openSearch)).toBe("⌘K");
    expect(formatKeybinding(KEYBINDINGS.openSelectedResultInSplit)).toBe("⇧↵");
  });

  it("spells the modifiers out elsewhere", () => {
    onPlatform("Win32");
    expect(formatKeybinding(KEYBINDINGS.openSearch)).toBe("Ctrl K");
    expect(formatKeybinding(KEYBINDINGS.openSelectedResultInSplit)).toBe("Shift ↵");
  });

  it("draws the arrows", () => {
    expect(formatKeybinding(KEYBINDINGS.selectNextResult)).toBe("↓");
  });
});

describe("isApplePlatform", () => {
  it.each([
    ["MacIntel", true],
    ["iPhone", true],
    ["Win32", false],
    ["Linux x86_64", false],
  ])("is %s -> %s", (platform, expected) => {
    onPlatform(platform);
    expect(isApplePlatform()).toBe(expected);
  });
});
