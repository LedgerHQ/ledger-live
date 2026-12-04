import React from "react";
import { Image, View, type StyleProp, type ViewStyle } from "react-native";
import Config from "react-native-config";
import { Lottie as SharedLottie } from "@shared/lottie/native";
import type { LottieSource } from "./types";

/** Resolves require() of a .lottie asset; uses the asset id when the bundler returns a bare path. */
export function resolveLottieSource(module: number): LottieSource {
  const uri = Image.resolveAssetSource(module)?.uri;
  if (
    uri &&
    (uri.startsWith("file://") || uri.startsWith("http://") || uri.startsWith("https://"))
  ) {
    return { uri };
  }
  return module;
}

type LottieProps = Readonly<{
  source: LottieSource;
  style?: StyleProp<ViewStyle>;
  loop?: boolean;
  autoPlay?: boolean;
  speed?: number;
  testID?: string;
}>;

function hasValidSource(source: LottieSource): source is { uri: string } | number {
  if (source == null) return false;
  if (typeof source === "number") return true;
  return Boolean(source.uri);
}

/** The shared Lottie, with an empty view in E2E (Detox) and for an invalid source. */
export function Lottie({
  source,
  style,
  loop = false,
  autoPlay = true,
  speed = 1,
  testID = "lottie",
}: LottieProps) {
  if (Config.DETOX) return <View testID={`${testID}-detox`} style={style} />;
  if (!hasValidSource(source)) return <View style={style} />;
  return (
    <SharedLottie
      testID={testID}
      source={source}
      style={style}
      loop={loop}
      autoPlay={autoPlay}
      speed={speed}
    />
  );
}
