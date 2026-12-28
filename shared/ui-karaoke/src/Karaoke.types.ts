import type { ReactNode } from "react";

/** The props contract of Karaoke, the same on every platform. */
export type KaraokeRootProps = Readonly<{
  /** Shown one at a time; the user taps to see the next one. */
  phrases: readonly string[];
  /** The "tap to continue" hint, also read by screen readers. */
  tapLabel: string;
  /** Replaces the tap hint on the last phrase, and keeps the sequence on screen. */
  action?: ReactNode;
  /** Runs on each tap with the index of what now shows: `phrases.length` means `Final`. */
  onAdvance?: (shownIndex: number) => void;
  /**
   * @platform web Shows the next phrase by itself after this wait: one value for every phrase, or
   * one per phrase (the last one is the wait before `Final`). A click still moves on at once.
   */
  autoAdvanceMs?: number | readonly number[];
  testID?: string;
  /** Sequence, Final, then anything that must sit above the tap area (a close bar). */
  children: ReactNode;
}>;

export type KaraokeFinalProps = Readonly<{
  /** Replaces the sequence after the last tap. */
  children: ReactNode;
}>;
