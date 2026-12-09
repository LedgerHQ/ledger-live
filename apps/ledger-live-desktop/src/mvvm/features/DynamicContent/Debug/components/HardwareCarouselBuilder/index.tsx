import React from "react";
import { HardwareCarouselBuilderView } from "./HardwareCarouselBuilderView";
import { useHardwareCarouselBuilderViewModel } from "./useHardwareCarouselBuilderViewModel";

export function HardwareCarouselBuilder() {
  return <HardwareCarouselBuilderView {...useHardwareCarouselBuilderViewModel()} />;
}
