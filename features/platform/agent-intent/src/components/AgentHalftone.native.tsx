import React, { type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, G, LinearGradient, Mask, Path, Rect, Stop } from "react-native-svg";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import type { AgentAvatar } from "../display/agentAvatar";
import { AgentAvatar as AgentMark } from "./AgentAvatar";
import { HeroScroll, collapsedTitleOpacity, headerCollapse, heroTransform } from "./headerCollapse";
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

function HeaderBackdrop({
  height,
  scrollY,
}: Readonly<{ height: number; scrollY: SharedValue<number> }>) {
  const opacity = useSharedValue(0);
  useAnimatedReaction(
    () => scrollY.get() > 0,
    (isContentUnderHeader, wasContentUnderHeader) => {
      if (isContentUnderHeader === wasContentUnderHeader) return;
      opacity.set(withTiming(isContentUnderHeader ? 1 : 0, HEADER_BACKDROP_FADE));
    },
  );
  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));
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

type CollapsedTitle = Readonly<{ avatar: AgentAvatar | undefined; title: string }>;

export function AgentHalftoneScrollView({
  avatar,
  headerHeight,
  contentStyle,
  hero,
  collapsedTitle,
  testID,
  children,
}: Readonly<{
  avatar: AgentAvatar | undefined;
  headerHeight: number;
  contentStyle?: StyleProp<ViewStyle>;
  hero?: ReactNode;
  collapsedTitle?: CollapsedTitle;
  testID?: string;
  children: ReactNode;
}>) {
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(event => {
    scrollY.set(event.contentOffset.y);
  });
  const heroStyle = useAnimatedStyle(() => ({
    transform: heroTransform(headerCollapse(scrollY.get())),
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: collapsedTitleOpacity(headerCollapse(scrollY.get())),
  }));
  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView testID={testID} scrollEventThrottle={16} onScroll={onScroll}>
        <AgentHalftone avatar={avatar} />
        <View style={[{ marginTop: headerHeight }, contentStyle]}>
          {hero ? (
            <Animated.View
              testID="agent-intent-hero"
              style={[{ transformOrigin: "top" }, heroStyle]}
            >
              <HeroScroll.Provider value={scrollY}>{hero}</HeroScroll.Provider>
            </Animated.View>
          ) : null}
          {children}
        </View>
      </Animated.ScrollView>
      <HeaderBackdrop height={headerHeight} scrollY={scrollY} />
      {collapsedTitle ? (
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID="agent-intent-collapsed-title"
          style={[
            { position: "absolute", top: 0, start: 0, end: 0, height: headerHeight },
            { justifyContent: "flex-end" },
            titleStyle,
          ]}
        >
          <Box
            lx={{
              height: "s64",
              marginHorizontal: "s56",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: "s8",
            }}
          >
            <AgentMark avatar={collapsedTitle.avatar} size={24} />
            <Text
              typography="heading4SemiBold"
              lx={{ color: "base", flexShrink: 1 }}
              numberOfLines={1}
            >
              {collapsedTitle.title}
            </Text>
          </Box>
        </Animated.View>
      ) : null}
    </View>
  );
}
