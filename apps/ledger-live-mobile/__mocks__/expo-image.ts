import { createElement } from "react";
import { Image as NativeImage, type ImageProps } from "react-native";

export const Image = ({ source, style }: Pick<ImageProps, "source" | "style">) =>
  createElement(NativeImage, { source, style });
