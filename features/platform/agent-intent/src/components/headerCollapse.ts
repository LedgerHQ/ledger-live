// Copied from agent-intent-frontend `src/shared/ui/headerCollapse.ts` and the `--header-collapse`
// classes of its agent pages.
import { createContext } from "react";
import type { SharedValue } from "react-native-reanimated";

const COLLAPSE_DISTANCE = 120;
const HERO_SINK_PX = 24;
const HERO_SHRINK = 0.12;
const HERO_IMAGE_FADE = 0.85;
const TITLE_FADE_IN_FROM = 0.6;

export function headerCollapse(scrollY: number): number {
  "worklet";
  const progress = Math.min(1, Math.max(0, scrollY / COLLAPSE_DISTANCE));
  return progress * progress * (3 - 2 * progress);
}

export function heroTransform(collapse: number) {
  "worklet";
  return [{ translateY: collapse * HERO_SINK_PX }, { scale: 1 - collapse * HERO_SHRINK }];
}

export function heroImageOpacity(collapse: number): number {
  "worklet";
  return 1 - collapse * HERO_IMAGE_FADE;
}

export function collapsedTitleOpacity(collapse: number): number {
  "worklet";
  const opacity = (collapse - TITLE_FADE_IN_FROM) / (1 - TITLE_FADE_IN_FROM);
  return Math.min(1, Math.max(0, opacity));
}

export const HeroScroll = createContext<SharedValue<number> | undefined>(undefined);
