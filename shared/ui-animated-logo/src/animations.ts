import darkCollapse from "./animations/dark-collapse.json";
import darkExpand from "./animations/dark-expand.json";
import lightCollapse from "./animations/light-collapse.json";
import lightExpand from "./animations/light-expand.json";
import type { AnimatedLogoTheme } from "./AnimatedLogo.types";

const animations = {
  dark: { collapse: darkCollapse, expand: darkExpand },
  light: { collapse: lightCollapse, expand: lightExpand },
};

export function getAnimationData(theme: AnimatedLogoTheme) {
  return animations[theme];
}
