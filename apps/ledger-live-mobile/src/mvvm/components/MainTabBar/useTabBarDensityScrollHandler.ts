import { useMemo } from "react";
import { createScrollCompactionHandler } from "@shared/scroll-compaction";
import { tabBarDensity } from "./tabBarDensityStore";
import { useIsTabBarDensityDriver } from "./useIsTabBarDensityDriver";

/**
 * JS-thread counterpart of `useScrollOffset({ drivesTabBarDensity })`, for scrollables that only
 * report scroll through a regular `onScroll` prop, such as live app webviews. Returns `undefined`
 * when the screen does not drive the bar, so the scrollable stops emitting scroll events.
 */
export function useTabBarDensityScrollHandler() {
  const isTabBarDriver = useIsTabBarDensityDriver();
  const updateDensity = useMemo(() => createScrollCompactionHandler(tabBarDensity), []);

  return isTabBarDriver ? updateDensity : undefined;
}
