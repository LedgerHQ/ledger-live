export type SuccessScreenProps = Readonly<{
  onFinish: () => void;
}>;

export type SuccessViewProps = Readonly<{
  phrases: readonly string[];
  tapLabel: string;
  onFinish: () => void;
}>;
