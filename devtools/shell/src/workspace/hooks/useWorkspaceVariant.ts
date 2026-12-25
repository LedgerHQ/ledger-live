import { useSyncExternalStore } from "react";

/** The layout the workspace takes for the window width: `large` is Desktop's minimum window width and up. */
export type WorkspaceVariant = "small" | "standard" | "large";

const LARGE_QUERY = "(min-width: 1024px)";
const STANDARD_QUERY = "(min-width: 640px)";

const matches = (query: string) => window.matchMedia?.(query).matches ?? true;

function subscribe(onChange: () => void) {
  const medias = [LARGE_QUERY, STANDARD_QUERY].map(query => window.matchMedia?.(query));
  for (const media of medias) media?.addEventListener("change", onChange);
  return () => {
    for (const media of medias) media?.removeEventListener("change", onChange);
  };
}

function getSnapshot(): WorkspaceVariant {
  if (matches(LARGE_QUERY)) return "large";
  return matches(STANDARD_QUERY) ? "standard" : "small";
}

export function useWorkspaceVariant(): WorkspaceVariant {
  return useSyncExternalStore(subscribe, getSnapshot, () => "large");
}
