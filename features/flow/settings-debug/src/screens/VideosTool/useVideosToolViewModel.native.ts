import { useCallback, useState } from "react";
import { useVideosToolLabels } from "../../copy/useVideosToolLabels";
import type { VideosToolProps, VideosToolResizeMode } from "./VideosTool.types";

const RESIZE_MODES = [
  { value: "contain", label: "contain" },
  { value: "cover", label: "cover" },
] as const satisfies readonly { value: VideosToolResizeMode; label: string }[];

function toResizeMode(value: string): VideosToolResizeMode {
  return value === "cover" ? "cover" : "contain";
}

export function useVideosToolViewModel({ videoKeys, renderVideo }: VideosToolProps) {
  const { showing, ...labels } = useVideosToolLabels();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [resizeMode, setResizeMode] = useState<VideosToolResizeMode>("contain");
  const [isFullScreen, setIsFullScreen] = useState(false);

  const selectedKey = videoKeys[selectedIndex] ?? "";
  const video = selectedKey ? renderVideo({ videoKey: selectedKey, resizeMode }) : null;

  const onSelectKey = useCallback(
    (value: string) => setSelectedIndex(Math.max(videoKeys.indexOf(value), 0)),
    [videoKeys],
  );

  return {
    ...labels,
    video,
    keyRow: {
      title: labels.videoKey,
      description: showing(selectedKey),
      trailing: {
        type: "select" as const,
        value: selectedKey,
        options: videoKeys.map(videoKey => ({ value: videoKey, label: videoKey })),
        onSelectOption: onSelectKey,
      },
    },
    resizeRow: {
      title: labels.resizeMode,
      trailing: {
        type: "segmented" as const,
        value: resizeMode,
        options: RESIZE_MODES,
        onSelectOption: (value: string) => setResizeMode(toResizeMode(value)),
      },
    },
    isFirst: selectedIndex === 0,
    isLast: selectedIndex >= videoKeys.length - 1,
    onPrevious: useCallback(() => setSelectedIndex(index => Math.max(index - 1, 0)), []),
    onNext: useCallback(
      () => setSelectedIndex(index => Math.min(index + 1, videoKeys.length - 1)),
      [videoKeys.length],
    ),
    isFullScreen,
    onOpenFullScreen: useCallback(() => setIsFullScreen(true), []),
    onCloseFullScreen: useCallback(() => setIsFullScreen(false), []),
  };
}
