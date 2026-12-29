import React, { type ReactNode, useState } from "react";
import Animated, { css, cubicBezier } from "react-native-reanimated";
import type { AgentAvatar } from "../display/agentAvatar";
import { AGENT_MARK_MOTIONS } from "../display/agentMarkMotion";
import { useReduceMotion } from "./useReduceMotion";

const FIRST_LINE_AT = 0.45;
const LINE_STAGGER_MS = 70;

/** What comes under the big image, line by line while the image appears; only when the page opens. */
export function RisingLine({
  avatar,
  line,
  children,
}: Readonly<{ avatar: AgentAvatar | undefined; line: number; children: ReactNode }>) {
  const reducedMotion = useReduceMotion();
  const [animationDelay] = useState(() => {
    const imageMs = avatar ? AGENT_MARK_MOTIONS[avatar.shape - 1].durationMs : 0;
    return Math.round(imageMs * FIRST_LINE_AT) + line * LINE_STAGGER_MS;
  });
  const motion = reducedMotion === undefined ? styles.waiting : [styles.rising, { animationDelay }];
  return (
    <Animated.View style={reducedMotion ? undefined : motion} testID="agent-intent-rising-line">
      {children}
    </Animated.View>
  );
}

const styles = css.create({
  waiting: { opacity: 0 },
  rising: {
    animationName: {
      from: { opacity: 0, transform: [{ translateY: 8 }] },
      to: { opacity: 1, transform: [{ translateY: 0 }] },
    },
    animationDuration: 480,
    animationTimingFunction: cubicBezier(0.2, 0, 0, 1),
    animationFillMode: "backwards",
  },
});
