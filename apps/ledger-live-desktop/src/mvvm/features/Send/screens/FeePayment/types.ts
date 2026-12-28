export type FeeResourceLabel = Readonly<{ label: string; description: string }>;

export type FeeResourceLabels = Readonly<{
  bandwidth: FeeResourceLabel;
  energy: FeeResourceLabel;
}>;
