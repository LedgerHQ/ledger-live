import { useCallback, useState } from "react";

export type ToolLayout = "list" | "grid";

let layoutOfSession: ToolLayout = "list";

export function resetSessionToolLayout(): void {
  layoutOfSession = "list";
}

export function isToolLayout(value: string): value is ToolLayout {
  return value === "list" || value === "grid";
}

/** The tool layout last picked in this app session, shared by every DevTools of the session. */
export function useSessionToolLayout() {
  const [layout, setLayout] = useState(layoutOfSession);
  const changeLayout = useCallback((next: ToolLayout) => {
    layoutOfSession = next;
    setLayout(next);
  }, []);
  return [layout, changeLayout] as const;
}
