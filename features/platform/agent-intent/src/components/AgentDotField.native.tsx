import React, { memo, useEffect, useMemo, useState } from "react";
import { PixelRatio, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  type SharedValue,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { G, Path } from "react-native-svg";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import {
  DOT_FIELD_HEIGHT,
  DOT_FIELD_LOOP_MS,
  DOT_FIELD_STILLS,
  dotFieldCurtain,
  dotFieldDim,
  dotFieldStill,
  dotFieldStillOpacity,
  mixTones,
} from "../display/agentDotField";
import type { DotFieldTones } from "../display/agentMarkDesign";
import { CanvasFade } from "./CanvasFade";
import { useReduceMotion } from "./useReduceMotion";

const CURTAIN_GRADIENT_HEIGHT = 40;
const CURTAIN_FILL_HEIGHT = 160;
const STILL_MOUNT_MS = 50;
// Like the web app, at most 2 pixels per point: each still is a bitmap kept in memory.
const STILL_SCALE = Math.min(1, 2 / PixelRatio.get());
const STILLS = Array.from({ length: DOT_FIELD_STILLS }, (_, still) => still);

const DotStill = memo(function DotStill({
  still,
  width,
  tones,
}: Readonly<{ still: number; width: number; tones: DotFieldTones }>) {
  const groups = useMemo(() => dotFieldStill(width, still), [width, still]);
  return (
    <Svg
      width={width * STILL_SCALE}
      height={DOT_FIELD_HEIGHT * STILL_SCALE}
      viewBox={`0 0 ${width} ${DOT_FIELD_HEIGHT}`}
    >
      <G fill="none" strokeLinecap="round">
        {groups.map(({ size, opacity, wave, path }) => (
          <Path
            key={path}
            d={path}
            stroke={mixTones(tones.base, tones.shape, wave)}
            strokeOpacity={opacity}
            strokeWidth={size}
          />
        ))}
      </G>
    </Svg>
  );
});

function FadingStill({
  still,
  phase,
  children,
}: Readonly<{ still: number; phase: SharedValue<number>; children: React.ReactNode }>) {
  const shown = useAnimatedStyle(() => ({ opacity: dotFieldStillOpacity(still, phase.get()) }));
  return (
    <Animated.View testID="agent-intent-dot-field-still" style={[styles.still, shown]}>
      {children}
    </Animated.View>
  );
}

function Curtain({ width, scrollY }: Readonly<{ width: number; scrollY: SharedValue<number> }>) {
  const rise = useAnimatedStyle(() => {
    const { top, fade } = dotFieldCurtain(scrollY.get());
    return { transform: [{ translateY: top }, { scaleY: fade / CURTAIN_GRADIENT_HEIGHT }] };
  });
  return (
    <Animated.View testID="agent-intent-dot-field-curtain" style={[styles.curtain, rise]}>
      <CanvasFade width={width} height={CURTAIN_GRADIENT_HEIGHT} to="top" />
      <Box lx={{ backgroundColor: "canvas" }} style={styles.curtainFill} />
    </Animated.View>
  );
}

export function AgentDotField({
  tones,
  scrollY,
  isFocused,
}: Readonly<{ tones: DotFieldTones; scrollY: SharedValue<number>; isFocused: boolean }>) {
  const { width } = useWindowDimensions();
  const isStill = useReduceMotion() !== false;
  const [drawn, setDrawn] = useState(1);
  const phase = useSharedValue(0);
  const isReady = drawn === DOT_FIELD_STILLS;

  // One still at a time, so opening the page doesn't wait for all of them.
  useEffect(() => {
    if (isStill || isReady) return;
    const timer = setInterval(
      () => setDrawn(count => Math.min(DOT_FIELD_STILLS, count + 1)),
      STILL_MOUNT_MS,
    );
    return () => clearInterval(timer);
  }, [isStill, isReady]);

  useEffect(() => {
    if (isStill) phase.set(0);
    if (isStill || !isReady || !isFocused) return;
    // A whole loop from where the waves stopped, so they go on without a jump.
    phase.set(
      withRepeat(
        withTiming(phase.get() + DOT_FIELD_STILLS, {
          duration: DOT_FIELD_LOOP_MS,
          easing: Easing.linear,
          reduceMotion: ReduceMotion.Never,
        }),
        -1,
        false,
        undefined,
        ReduceMotion.Never,
      ),
    );
    return () => cancelAnimation(phase);
  }, [isStill, isReady, isFocused, phase]);

  const dim = useAnimatedStyle(() => ({ opacity: dotFieldDim(scrollY.get()) }));
  return (
    <View pointerEvents="none" testID="agent-intent-halftone" style={styles.field}>
      <Animated.View testID="agent-intent-dot-field-stills" style={[StyleSheet.absoluteFill, dim]}>
        {STILLS.slice(0, isStill ? 1 : drawn).map(still => (
          <FadingStill key={still} still={still} phase={phase}>
            <DotStill still={still} width={width} tones={tones} />
          </FadingStill>
        ))}
      </Animated.View>
      <Curtain width={width} scrollY={scrollY} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    position: "absolute",
    top: 0,
    start: 0,
    end: 0,
    height: DOT_FIELD_HEIGHT,
    overflow: "hidden",
  },
  curtain: { position: "absolute", top: 0, start: 0, end: 0, transformOrigin: "top" },
  curtainFill: { height: CURTAIN_FILL_HEIGHT, marginTop: -1 },
  still: {
    position: "absolute",
    top: 0,
    start: 0,
    transformOrigin: "top left",
    transform: [{ scale: 1 / STILL_SCALE }],
  },
});
