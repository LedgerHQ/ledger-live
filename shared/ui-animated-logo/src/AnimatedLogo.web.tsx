import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Lottie } from "@shared/lottie/web";
import type { AnimatedLogoProps } from "./AnimatedLogo.types";
import { getAnimationData } from "./animations";

export function AnimatedLogo({
  collapsed,
  theme,
  width = 100,
  height = 35,
  disabled = false,
}: AnimatedLogoProps) {
  const prevCollapsed = useRef(collapsed);
  const [playing, setPlaying] = useState(false);
  const { collapse, expand } = getAnimationData(theme);
  const handleComplete = useCallback(() => setPlaying(false), []);

  useLayoutEffect(() => {
    if (prevCollapsed.current !== collapsed) {
      prevCollapsed.current = collapsed;
      if (!disabled) {
        setPlaying(true);
      }
    }
  }, [collapsed, disabled]);

  const animationData = collapsed === playing ? collapse : expand;

  return (
    <Lottie
      key={theme}
      source={animationData}
      role="presentation"
      autoPlay={false}
      paused={disabled || !playing}
      onComplete={handleComplete}
      style={{ flexShrink: 0, width, height }}
    />
  );
}
