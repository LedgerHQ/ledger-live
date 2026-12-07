import { useState } from "react";

export type OsUpdatesDebugMode = "gallery" | "liveFlow";

export function useOsUpdatesDebugPageViewModel() {
  const [mode, setMode] = useState<OsUpdatesDebugMode>("gallery");

  return { mode, onSelectMode: setMode };
}

export type OsUpdatesDebugPageViewModel = ReturnType<typeof useOsUpdatesDebugPageViewModel>;
