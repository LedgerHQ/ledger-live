import React, { type ReactNode, useState } from "react";
import { ScrollView, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import Svg, { Defs, G, LinearGradient, Mask, Path, Rect, Stop } from "react-native-svg";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import type { AgentAvatar } from "../display/agentAvatar";
import {
  AGENT_HALFTONE_DARK,
  AGENT_HALFTONE_LIGHT,
  AGENT_HALFTONE_SIZE,
  type AgentHalftoneArt,
} from "../display/agentHalftoneArt";
import { AGENT_MARK_PALETTES } from "../display/agentMarkDesign";

const { width: ART_WIDTH, height: ART_HEIGHT } = AGENT_HALFTONE_SIZE;
const FADE_START = ART_HEIGHT * 0.55;
const HEADER_BACKDROP_FADE = { duration: 150 };

function Strokes({ art, stroke }: Readonly<{ art: AgentHalftoneArt; stroke: string }>) {
  return (
    <G fill="none" stroke={stroke} strokeLinecap="round">
      {art.strokes.map(([width, path]) => (
        <Path key={path} strokeWidth={width} d={path} />
      ))}
    </G>
  );
}

export function AgentHalftone({ avatar }: Readonly<{ avatar: AgentAvatar | undefined }>) {
  const { colorScheme } = useTheme();
  const palette = avatar && AGENT_MARK_PALETTES[avatar.palette - 1];
  if (!palette) return null;

  const isDark = colorScheme === "dark";
  const art = isDark ? AGENT_HALFTONE_DARK : AGENT_HALFTONE_LIGHT;
  const color = isDark ? palette.halftone.dark : palette.halftone.light;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        start: 0,
        end: 0,
        aspectRatio: ART_WIDTH / ART_HEIGHT,
      }}
    >
      <Svg
        testID="agent-intent-halftone"
        width="100%"
        height="100%"
        viewBox={`0 0 ${ART_WIDTH} ${ART_HEIGHT}`}
      >
        <Defs>
          <LinearGradient id="tint" gradientUnits="userSpaceOnUse" {...art.gradient}>
            {art.stops.map(([offset, opacity]) => (
              <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
            ))}
          </LinearGradient>
          <LinearGradient
            id="fade"
            gradientUnits="userSpaceOnUse"
            x1={0}
            y1={FADE_START}
            x2={0}
            y2={ART_HEIGHT}
          >
            <Stop offset={0} stopColor="#fff" />
            <Stop offset={1} stopColor="#000" />
          </LinearGradient>
          <Mask id="visible">
            <Rect width={ART_WIDTH} height={ART_HEIGHT} fill="url(#fade)" />
            {art.dots === "holes" ? <Strokes art={art} stroke="#000" /> : null}
          </Mask>
        </Defs>
        <G mask="url(#visible)" opacity={0.35}>
          {art.dots === "holes" ? (
            <Rect width={ART_WIDTH} height={ART_HEIGHT} fill="url(#tint)" />
          ) : (
            <Strokes art={art} stroke="url(#tint)" />
          )}
        </G>
      </Svg>
    </View>
  );
}

export function HeaderBackdrop({
  height,
  isVisible,
}: Readonly<{ height: number; isVisible: boolean }>) {
  const fade = useAnimatedStyle(
    () => ({ opacity: withTiming(isVisible ? 1 : 0, HEADER_BACKDROP_FADE) }),
    [isVisible],
  );
  return (
    <Animated.View
      pointerEvents="none"
      testID="agent-intent-header-backdrop"
      style={[{ position: "absolute", top: 0, start: 0, end: 0, height }, fade]}
    >
      <Box lx={{ flex: 1, backgroundColor: "canvas" }} />
    </Animated.View>
  );
}

export function AgentHalftoneScrollView({
  avatar,
  headerHeight,
  contentStyle,
  testID,
  children,
}: Readonly<{
  avatar: AgentAvatar | undefined;
  headerHeight: number;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
  children: ReactNode;
}>) {
  const [isContentUnderHeader, setIsContentUnderHeader] = useState(false);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        testID={testID}
        scrollEventThrottle={16}
        onScroll={event => setIsContentUnderHeader(event.nativeEvent.contentOffset.y > 0)}
      >
        <AgentHalftone avatar={avatar} />
        <View style={[{ marginTop: headerHeight }, contentStyle]}>{children}</View>
      </ScrollView>
      <HeaderBackdrop height={headerHeight} isVisible={isContentUnderHeader} />
    </View>
  );
}
