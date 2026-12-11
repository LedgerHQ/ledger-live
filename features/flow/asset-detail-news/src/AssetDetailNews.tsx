import React from "react";
import type { AssetDetailNewsProps } from "./AssetDetailNews.types";
import { AssetDetailNewsView } from "./AssetDetailNewsView";
import { useAssetDetailNewsViewModel } from "./useAssetDetailNewsViewModel";

export function AssetDetailNews(props: AssetDetailNewsProps) {
  return <AssetDetailNewsView {...useAssetDetailNewsViewModel(props)} />;
}
