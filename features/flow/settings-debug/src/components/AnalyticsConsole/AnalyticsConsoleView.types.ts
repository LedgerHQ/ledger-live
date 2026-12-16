import type { LoggableEvent } from "@shared/analytics";

export type LoggableEventRenderable = LoggableEvent & {
  id: number;
  source?: string;
};

export type ConsolePosition = "left" | "right";

export type ConsoleVisibility = "opaque" | "transparent" | "hidden";

export type SourceFilter = "all" | "app" | "wallet-apps";

export type AnalyticsConsoleViewProps = Readonly<{
  position: ConsolePosition;
  visibility: ConsoleVisibility;
  showVisibilityPill: boolean;
  showExtraProps: boolean;
  hideSyncEvents: boolean;
  searchQuery: string;
  sourceFilter: SourceFilter;
  filteredItems: LoggableEventRenderable[];
  totalCount: number;
  trackingEnabled?: boolean;
  trackingDisabledReason?: string;
  testID?: string;
  setShowExtraProps: (checked: boolean) => void;
  setHideSyncEvents: (checked: boolean) => void;
  setSearchQuery: (value: string) => void;
  setSourceFilter: (filter: SourceFilter) => void;
  onClearSearch: () => void;
  onClearEvents: () => void;
  onToggleVisibility: () => void;
  onCloseConsole: () => void;
  onTogglePosition: () => void;
}>;
