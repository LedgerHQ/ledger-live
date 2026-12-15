import { useCallback } from "react";
import type { CacheBustedLiveAppsDB } from "./types";

export function useCacheBustedLiveApps([cacheBustedLiveAppsDb, setState]: CacheBustedLiveAppsDB) {
  const getLatest = useCallback(
    (manifestId: string) => {
      return cacheBustedLiveAppsDb?.[manifestId];
    },
    [cacheBustedLiveAppsDb],
  );
  const edit = useCallback(
    (manifestId: string, cacheBustingId: number) => {
      setState(state => ({
        ...state,
        cacheBustedLiveApps: {
          ...state.cacheBustedLiveApps,
          [manifestId]: cacheBustingId,
          init: 1,
        },
      }));
    },
    [setState],
  );
  return { getLatest, edit };
}
