import React from "react";
import type { VideosToolProps } from "./VideosTool.types";
import { VideosToolView } from "./VideosToolView";
import { useVideosToolViewModel } from "./useVideosToolViewModel";

export function VideosTool(props: VideosToolProps) {
  return <VideosToolView {...useVideosToolViewModel(props)} />;
}
