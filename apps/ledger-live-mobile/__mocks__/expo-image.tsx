import React from "react";
import { Image as RNImage, type ImageProps } from "react-native";

type ExpoImageMockProps = Omit<ImageProps, "resizeMode"> & {
  contentFit?: ImageProps["resizeMode"];
  priority?: "low" | "normal" | "high";
};

export const Image = ({ contentFit, priority: _priority, ...props }: ExpoImageMockProps) => (
  <RNImage {...props} resizeMode={contentFit} />
);
