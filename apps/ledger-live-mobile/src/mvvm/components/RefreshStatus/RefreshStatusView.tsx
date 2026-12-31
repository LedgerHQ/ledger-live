import React, { useCallback, useState } from "react";
import { useWindowDimensions, type LayoutChangeEvent, type TextLayoutEvent } from "react-native";
import { Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import { Warning } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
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

type StatusTextProps = Readonly<{ testID: string; children: string }>;

const FittedText = ({ testID, children }: StatusTextProps) => {
  const [fitWidth, setFitWidth] = useState<number>();

  const onTextLayout = useCallback((event: TextLayoutEvent) => {
    const { lines } = event.nativeEvent;
    if (lines.length === 0) return;
    setFitWidth(Math.ceil(Math.max(...lines.map(line => line.width))));
  }, []);

  return (
    <Text
      testID={testID}
      typography="body2"
      lx={{ color: "base", flexShrink: 1, textAlign: "center" }}
      style={{ width: fitWidth }}
      onTextLayout={onTextLayout}
    >
      {children}
    </Text>
  );
};

const StatusText = ({ testID, children }: StatusTextProps) => {
  const { width, fontScale } = useWindowDimensions();
  return (
    <FittedText key={`${width}-${fontScale}-${children}`} testID={testID}>
      {children}
    </FittedText>
  );
};

type Props = RefreshStatus & Readonly<{ testID: string }>;

export const RefreshStatusView = ({ isVisible, isRefreshing, outcome, labels, testID }: Props) => {
  const progress = useSharedValue(0);
  const [contentHeight, setContentHeight] = useState(0);
  const contentOpacity = useSharedValue(1);

  const styles = useStyleSheet(
    theme => ({
      wrapper: { overflow: "hidden" as const },
      content: {
        position: "absolute" as const,
        top: 0,
        left: 0,
        right: 0,
        flexDirection: "row" as const,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        gap: theme.spacings.s8,
        paddingTop: theme.spacings.s32,
        paddingBottom: theme.spacings.s8,
        paddingHorizontal: theme.spacings.s16,
      },
    }),
    [],
  );

  useAnimatedReaction(
    () => isVisible,
    visible => {
      const timing = withTiming(visible ? 1 : 0, { duration: FADE_DURATION_MS });
      progress.value = visible ? withDelay(SHOW_DELAY_MS, timing) : timing;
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

  const onContentLayout = useCallback((event: LayoutChangeEvent) => {
    setContentHeight(event.nativeEvent.layout.height);
  }, []);

  const animatedStyle = useAnimatedStyle(
    () => ({
      height: progress.value * contentHeight,
      opacity: progress.value,
    }),
    [progress, contentHeight],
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

  const content = getContent();

  return (
    <Animated.View style={[styles.wrapper, animatedStyle]} testID={testID}>
      <Animated.View
        style={[styles.content, contentAnimatedStyle]}
        onLayout={content ? onContentLayout : undefined}
      >
        {content}
      </Animated.View>
    </Animated.View>
  );
};
