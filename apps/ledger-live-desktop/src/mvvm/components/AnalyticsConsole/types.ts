import type { LoggableEvent } from "@shared/analytics";

export type LoggableEventRenderable = LoggableEvent & {
  id: number;
  source?: string;
};

export type ConsolePosition = "left" | "right";

export type ConsoleVisibility = "opaque" | "transparent" | "hidden";

export type SourceFilter = "all" | "desktop" | "live-apps";
