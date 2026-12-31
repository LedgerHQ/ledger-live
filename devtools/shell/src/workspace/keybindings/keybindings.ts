export type Keybinding = Readonly<{
  key: string;
  /** ⌘ on Apple platforms, Ctrl elsewhere. */
  mod?: boolean;
  shift?: boolean;
}>;

export const KEYBINDINGS = {
  openSearch: { key: "k", mod: true },
  selectNextResult: { key: "ArrowDown" },
  selectPreviousResult: { key: "ArrowUp" },
  openSelectedResult: { key: "Enter" },
  openSelectedResultInSplit: { key: "Enter", shift: true },
} as const satisfies Record<string, Keybinding>;

type ModifierEvent = Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">;

const KEY_SYMBOLS: Readonly<Record<string, string>> = {
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  Enter: "↵",
  Escape: "Esc",
};

export function isApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const { userAgentData } = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /Mac|iPhone|iPad/i.test(userAgentData?.platform ?? navigator.platform);
}

/** Exact match: a binding without `shift` or `mod` does not fire while those are held. */
export function matchesKeybinding(event: ModifierEvent, binding: Keybinding): boolean {
  const apple = isApplePlatform();
  const modPressed = apple ? event.metaKey : event.ctrlKey;
  const otherModPressed = apple ? event.ctrlKey : event.metaKey;
  return (
    event.key.toLowerCase() === binding.key.toLowerCase() &&
    modPressed === Boolean(binding.mod) &&
    !otherModPressed &&
    event.shiftKey === Boolean(binding.shift) &&
    !event.altKey
  );
}

/** `⌘K` on Apple platforms, `Ctrl K` elsewhere. */
export function formatKeybinding(binding: Keybinding): string {
  const apple = isApplePlatform();
  const key = KEY_SYMBOLS[binding.key] ?? binding.key.toUpperCase();
  const parts = [
    binding.mod && (apple ? "⌘" : "Ctrl"),
    binding.shift && (apple ? "⇧" : "Shift"),
    key,
  ];
  return parts.filter(Boolean).join(apple ? "" : " ");
}
