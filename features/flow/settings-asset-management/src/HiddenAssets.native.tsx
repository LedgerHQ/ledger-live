import React from "react";
import type { HiddenAssetsProps } from "./HiddenAssets.types";
import { HiddenAssetsView } from "./HiddenAssetsView";
import { useHiddenAssetsViewModel } from "./useHiddenAssetsViewModel";

export function HiddenAssets(props: HiddenAssetsProps) {
  return <HiddenAssetsView {...useHiddenAssetsViewModel(props)} />;
}
