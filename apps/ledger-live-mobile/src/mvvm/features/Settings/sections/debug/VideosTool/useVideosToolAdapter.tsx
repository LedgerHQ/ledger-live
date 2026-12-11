import React, { type ComponentProps, useCallback, useMemo } from "react";
import Video from "react-native-video";
import type { VideosToolProps, VideosToolVideo } from "@features/flow-settings-debug/native";
import videos from "../../../../../../../assets/videos";

const VIDEO_SOURCES: Readonly<Record<string, ComponentProps<typeof Video>["source"]>> = videos;

export function useVideosToolAdapter(): VideosToolProps {
  const videoKeys = useMemo(() => Object.keys(VIDEO_SOURCES), []);
  const renderVideo = useCallback(
    ({ videoKey, resizeMode }: VideosToolVideo) => (
      <Video
        style={{ flex: 1, width: "100%" }}
        source={VIDEO_SOURCES[videoKey]}
        disableFocus
        muted
        repeat
        resizeMode={resizeMode}
      />
    ),
    [],
  );
  return { videoKeys, renderVideo };
}
