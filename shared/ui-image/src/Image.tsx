import React from "react";
import type { ImageRequireSource, ImageStyle, StyleProp } from "react-native";
import { Image as ExpoImage } from "expo-image";

export type ImageProps = Readonly<{
  source: Readonly<{ uri: string }> | ImageRequireSource;
  style?: StyleProp<ImageStyle>;
  resizeMode: "cover" | "contain";
  priority?: "normal" | "high";
}>;

export function Image({
  source,
  style,
  resizeMode,
  priority = "normal",
}: ImageProps): React.JSX.Element {
  return (
    <ExpoImage
      source={source}
      style={style}
      contentFit={resizeMode}
      priority={priority}
      cachePolicy="memory-disk"
      transition={null}
    />
  );
}
