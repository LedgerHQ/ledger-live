import React, { useCallback, useState } from "react";
import type { LayoutChangeEvent, NativeSyntheticEvent, TextLayoutEventData } from "react-native";
import { Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import { Warning } from "@ledgerhq/lumen-ui-rnative/symbols";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedReaction,
  withTiming,
  withDelay,
} from "react-native-reanimated";
import { AnimatedCheckmark, CONTENT_FADE_MS } from "./AnimatedCheckmark";
import type { RefreshStatus } from "./types";

const FADE_DURATION_MS = 300;
const SHOW_DELAY_MS = 32;

const innerStyle = {
  paddingTop: 32,
  paddingBottom: 8,
  paddingHorizontal: 16,
  position: "absolute" as const,
  top: 0,
  left: 0,
  right: 0,
  alignItems: "center" as const,
  flexDirection: "row" as const,
  justifyContent: "center" as const,
  gap: 8,
};

const StatusText = ({ testID, children }: { testID: string; children: string }) => {
  const [fit, setFit] = useState<{ text: string; width: number }>();

  const onTextLayout = useCallback(
    (event: NativeSyntheticEvent<TextLayoutEventData>) => {
      const width = Math.ceil(Math.max(...event.nativeEvent.lines.map(line => line.width)));
      setFit(previous =>
        previous?.text === children && previous.width === width
          ? previous
          : { text: children, width },
      );
    },
    [children],
  );

  return (
    <Text
      testID={testID}
      typography="body2"
      lx={{ color: "base", flexShrink: 1, textAlign: "center" }}
      style={fit?.text === children ? { width: fit.width } : undefined}
      onTextLayout={onTextLayout}
    >
      {children}
    </Text>
  );
};

type Props = RefreshStatus & Readonly<{ testID: string }>;

export const RefreshStatusView = ({ isVisible, isRefreshing, outcome, labels, testID }: Props) => {
  const opacity = useSharedValue(0);
  const height = useSharedValue(0);
  const contentOpacity = useSharedValue(1);
  const [contentHeight, setContentHeight] = useState(0);

  const onContentLayout = useCallback((event: LayoutChangeEvent) => {
    setContentHeight(event.nativeEvent.layout.height);
  }, []);

  useAnimatedReaction(
    () => (isVisible ? contentHeight : 0),
    targetHeight => {
      height.value = isVisible
        ? withDelay(SHOW_DELAY_MS, withTiming(targetHeight, { duration: FADE_DURATION_MS }))
        : withTiming(0, { duration: FADE_DURATION_MS });
    },
  );

  useAnimatedReaction(
    () => isVisible,
    visible => {
      opacity.value = visible
        ? withDelay(SHOW_DELAY_MS, withTiming(1, { duration: FADE_DURATION_MS }))
        : withTiming(0, { duration: FADE_DURATION_MS });
    },
  );

  useAnimatedReaction(
    () => isRefreshing,
    (_current, previous) => {
      if (previous === null) return;
      contentOpacity.value = 0;
      contentOpacity.value = withDelay(50, withTiming(1, { duration: CONTENT_FADE_MS }));
    },
  );

  const animatedStyle = useAnimatedStyle(
    () => ({
      height: height.value,
      opacity: opacity.value,
      overflow: "hidden",
    }),
    [height, opacity],
  );

  const contentAnimatedStyle = useAnimatedStyle(
    () => ({
      opacity: contentOpacity.value,
    }),
    [contentOpacity],
  );

  const getContent = () => {
    if (isRefreshing) {
      return (
        <>
          <Spinner size={16} testID={`${testID}-spinner`} />
          <StatusText testID={`${testID}-refreshing`}>{labels.refreshing}</StatusText>
        </>
      );
    }

    if (outcome === "error") {
      return (
        <>
          <Warning size={16} color="error" />
          <StatusText testID={`${testID}-error`}>{labels.syncError}</StatusText>
        </>
      );
    }

    if (outcome === "offline") {
      return (
        <>
          <Warning size={16} color="warning" />
          <StatusText testID={`${testID}-offline`}>{labels.offline}</StatusText>
        </>
      );
    }

    if (outcome === "success") {
      return (
        <>
          <AnimatedCheckmark testID={`${testID}-checkmark`} />
          <StatusText testID={`${testID}-up-to-date`}>{labels.upToDate}</StatusText>
        </>
      );
    }

    return null;
  };

  return (
    <Animated.View style={animatedStyle} testID={testID}>
      <Animated.View style={[innerStyle, contentAnimatedStyle]} onLayout={onContentLayout}>
        {getContent()}
      </Animated.View>
    </Animated.View>
  );
};
