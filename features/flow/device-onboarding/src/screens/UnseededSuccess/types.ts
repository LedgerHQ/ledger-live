export type UnseededSuccessScreenProps = Readonly<{
  /** Completes the onboarding and leaves the funnel: the app owns both. */
  onDone: () => void;
}>;

export type UnseededSuccessViewProps = Readonly<{
  phrases: readonly string[];
  tapLabel: string;
  actionLabel: string;
  onAction: () => void;
}>;

export type UnseededSuccessWebViewProps = Readonly<
  UnseededSuccessViewProps & {
    autoAdvanceMs: number;
  }
>;
