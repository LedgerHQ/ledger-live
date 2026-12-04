import type { UnseededFunnel } from "../../hooks/useUnseededFunnelTracking";

export type RecoverNewSeedScreenProps = Readonly<{
  /** Set for a tracked funnel: the pitch then sends its events. */
  funnel?: UnseededFunnel | null;
  suspendSheets?: boolean;
  /** The "recoverDetailedDrawerOnboarding" flag: Start opens the detail sheet before Recover. */
  showsDetail?: boolean;
  onSkip: () => void;
  onRemindLater: () => void;
  onOpenLiveApp: () => void;
  onClose: () => void;
}>;

export type RecoverSheetPoint = Readonly<{
  id: "identity" | "security" | "legacy";
  title: string;
  description: string;
}>;

export type RecoverDetailSheet = Readonly<{
  title: string;
  points: readonly RecoverSheetPoint[];
  startLabel: string;
  remindLabel: string;
  onStart: () => void;
  onRemind: () => void;
  onClose: () => void;
  /** Called by the sheet once it is on screen: a queued or suspended sheet sends no page. */
  onOpened: () => void;
}>;

export type RecoverNewSeedViewProps = Readonly<{
  phrases: readonly string[];
  tapLabel: string;
  closeLabel: string;
  title: string;
  description: string;
  price: string;
  protectLabel: string;
  skipLabel: string;
  onAdvance: (shownIndex: number) => void;
  onProtect: () => void;
  onSkip: () => void;
  onClose: () => void;
  sheet: RecoverDetailSheet | null;
}>;
