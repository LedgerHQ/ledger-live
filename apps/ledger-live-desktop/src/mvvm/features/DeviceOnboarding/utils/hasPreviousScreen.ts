export function hasPreviousScreen(navigator: object): boolean {
  const memoryIndex = (navigator as { index?: unknown }).index;
  if (typeof memoryIndex === "number") return memoryIndex > 0;
  const browserIndex = (window.history.state as { idx?: number } | null)?.idx;
  return typeof browserIndex === "number" && browserIndex > 0;
}
