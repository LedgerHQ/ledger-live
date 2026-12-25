export type SuccessScreenProps = Readonly<{
  onFinish: () => void;
}>;

export type SuccessViewProps = Readonly<{
  phrases: readonly string[];
  tapLabel: string;
  onFinish: () => void;
}>;

/** The web success: the button is the only way out, and the phrases move on by themselves. */
export type SuccessWebViewProps = Readonly<{
  phrases: readonly string[];
  tapLabel: string;
  actionLabel: string;
  autoAdvanceMs: number;
  onFinish: () => void;
}>;
