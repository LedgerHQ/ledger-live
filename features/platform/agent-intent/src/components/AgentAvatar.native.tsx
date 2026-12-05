import React from "react";
import { View } from "react-native";
import { Skeleton } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import type { AgentAvatar as AgentAvatarValue } from "../display/agentAvatar";
import { AGENT_MARK_PALETTES, AGENT_MARK_SHAPES } from "../display/agentMarkDesign";

const MARK_BOX = 48;
const CIRCLE_RADIUS = 8;

type AgentAvatarProps = Readonly<{ avatar: AgentAvatarValue | undefined; size: number }>;

export function AgentAvatar({ avatar, size }: AgentAvatarProps) {
  const { colorScheme } = useTheme();
  const circles = avatar && AGENT_MARK_SHAPES[avatar.shape - 1];
  const palette = avatar && AGENT_MARK_PALETTES[avatar.palette - 1];
  if (!circles || !palette) {
    return (
      <Skeleton
        style={{ width: size, height: size, borderRadius: size / 2 }}
        testID="agent-intent-avatar-placeholder"
      />
    );
  }

  const [highlight, rest] = colorScheme === "dark" ? palette.dark : palette.light;
  const scale = size / MARK_BOX;
  const diameter = CIRCLE_RADIUS * 2 * scale;
  return (
    <View style={{ width: size, height: size }} testID="agent-intent-avatar">
      {circles.map(([x, y, highlighted]) => (
        <View
          key={`${x}-${y}`}
          style={{
            position: "absolute",
            start: (x - CIRCLE_RADIUS) * scale,
            top: (y - CIRCLE_RADIUS) * scale,
            width: diameter,
            height: diameter,
            borderRadius: diameter / 2,
            backgroundColor: highlighted ? highlight : rest,
          }}
        />
      ))}
    </View>
  );
}
