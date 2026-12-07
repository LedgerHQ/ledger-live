import type { ReactNode } from "react";

export type VideosToolResizeMode = "contain" | "cover";

export type VideosToolVideo = Readonly<{
  videoKey: string;
  resizeMode: VideosToolResizeMode;
}>;

export type VideosToolProps = Readonly<{
  /** The videos the app ships, in the order of the picker. */
  videoKeys: readonly string[];
  /** Plays a video, filling the space it is given. The app owns the player. */
  renderVideo: (video: VideosToolVideo) => ReactNode;
}>;
