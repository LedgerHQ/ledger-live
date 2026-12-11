import React from "react";
import type { AssetDetailAboutProps } from "./AssetDetailAbout.types";
import { AssetDetailAboutView } from "./AssetDetailAboutView";
import { useAssetDetailAboutViewModel } from "./useAssetDetailAboutViewModel";

export function AssetDetailAbout(props: AssetDetailAboutProps) {
  return <AssetDetailAboutView {...useAssetDetailAboutViewModel(props)} />;
}
