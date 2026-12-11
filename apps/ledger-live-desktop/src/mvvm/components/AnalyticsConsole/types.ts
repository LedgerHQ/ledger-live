import type { LoggableEvent } from "@shared/analytics";

export type LoggableEventRenderable = LoggableEvent & {
  id: number;
};

export type ConsolePosition = "left" | "right";

export type ConsoleVisibility = "opaque" | "transparent" | "hidden";
