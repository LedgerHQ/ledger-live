import { useCallback, useState } from "react";
import { DEFAULT_DEBUG_MENU_LAYOUT, type DebugMenuLayout } from "../model/debugVocabulary";

let layoutOfSession: DebugMenuLayout = DEFAULT_DEBUG_MENU_LAYOUT;

export function resetSessionLayout(): void {
  layoutOfSession = DEFAULT_DEBUG_MENU_LAYOUT;
}

export function useSessionLayout() {
  const [layout, setLayout] = useState(layoutOfSession);
  const changeLayout = useCallback((next: DebugMenuLayout) => {
    layoutOfSession = next;
    setLayout(next);
  }, []);
  return [layout, changeLayout] as const;
}
