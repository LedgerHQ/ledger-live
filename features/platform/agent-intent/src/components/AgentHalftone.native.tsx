import React, { type ReactNode, useEffect } from "react";
import { View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import type { AgentAvatar } from "../display/agentAvatar";
import { AgentDotField } from "./AgentDotField";
import { type AgentPageScroll, AgentTopBarTitle } from "./AgentTopBar";
import { CanvasFade } from "./CanvasFade";
import { HeroScroll, barLift, headerCollapse, heroTransform } from "./headerCollapse";
import { AGENT_MARK_PALETTES } from "../display/agentMarkDesign";

const BACKDROP_FADE_HEIGHT = 32;

function HeaderBackdrop({
  height,
  scrollY,
}: Readonly<{ height: number; scrollY: AgentPageScroll }>) {
  const { width } = useWindowDimensions();
  const shown = useAnimatedStyle(() => {
    const collapse = headerCollapse(scrollY.get());
    return { opacity: collapse, transform: [{ translateY: 2 * barLift(collapse) }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      testID="agent-intent-header-backdrop"
      style={[{ position: "absolute", top: 0, start: 0, end: 0 }, shown]}
    >
      <Box lx={{ backgroundColor: "canvas" }} style={{ height }} />
      <CanvasFade width={width} height={BACKDROP_FADE_HEIGHT} to="bottom" />
    </Animated.View>
  );
}

export function AgentHalftoneScrollView({
  avatar,
  headerHeight,
  contentStyle,
  hero,
  collapsedTitle,
  scrollY: hostScrollY,
  isFocused = true,
  testID,
  children,
}: Readonly<{
  avatar: AgentAvatar | undefined;
  headerHeight: number;
  contentStyle?: StyleProp<ViewStyle>;
  hero?: ReactNode;
  /** For a page whose top bar is empty at rest: fades in, with the mark, as the bar collapses. */
  collapsedTitle?: string;
  scrollY?: AgentPageScroll;
  /** False while another screen covers the page, which stays mounted: its dots stop moving. */
  isFocused?: boolean;
  testID?: string;
  children: ReactNode;
}>) {
  const ownScrollY = useSharedValue(0);
  const scrollY = hostScrollY ?? ownScrollY;
  // The host's top bar outlives this page when another state replaces it.
  useEffect(() => () => scrollY.set(0), [scrollY]);
  const onScroll = useAnimatedScrollHandler(event => {
    scrollY.set(event.contentOffset.y);
  });
  const heroStyle = useAnimatedStyle(() => ({
    transform: heroTransform(headerCollapse(scrollY.get())),
  }));
  const { colorScheme } = useTheme();
  const palette = avatar && AGENT_MARK_PALETTES[avatar.palette - 1];
  return (
    <View style={{ flex: 1 }}>
      {palette ? (
        <AgentDotField
          tones={colorScheme === "dark" ? palette.dotField.dark : palette.dotField.light}
          scrollY={scrollY}
          isFocused={isFocused}
        />
      ) : null}
      <Animated.ScrollView testID={testID} scrollEventThrottle={16} onScroll={onScroll}>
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
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          testID="agent-intent-collapsed-title"
          style={[
            { position: "absolute", top: 0, start: 0, end: 0, height: headerHeight },
            { justifyContent: "flex-end" },
          ]}
        >
          <AgentTopBarTitle
            avatar={avatar}
            scrollY={scrollY}
            emptyAtRest
            style={{ height: 64, marginHorizontal: 56 }}
          >
            <Text
              typography="heading4SemiBold"
              lx={{ color: "base", flexShrink: 1 }}
              numberOfLines={1}
            >
              {collapsedTitle}
            </Text>
          </AgentTopBarTitle>
        </View>
      ) : null}
    </View>
  );
}
