import type { InfoStatePreset, InfoStateProps } from "@shared/ui-info-state";

export type InfoStateToolProps = Readonly<{
  testID?: string;
}>;

export type InfoStateSize = NonNullable<InfoStateProps["size"]>;

export type InfoStateContentProps = Pick<
  InfoStateProps,
  "banner" | "description" | "primaryCta" | "secondaryCta" | "size" | "title"
>;

export type InfoStateControlViewProps = Readonly<{
  id: string;
  label: string;
  selected: boolean;
  onPress: () => void;
}>;

export type InfoStateControlSectionViewProps = Readonly<{
  title: string;
  controls: readonly InfoStateControlViewProps[];
}>;

export type InfoStatePreviewViewProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset: InfoStatePreset;
  content: InfoStateContentProps;
  containerTestID: string;
  testID: string;
}>;

export type InfoStateToolViewProps = Readonly<{
  intro: string;
  controlsTitle: string;
  sections: readonly InfoStateControlSectionViewProps[];
  openPreview: Readonly<{ label: string; onPress: () => void }>;
  openCyclePreview: Readonly<{ label: string; onPress: () => void }>;
  preview: InfoStatePreviewViewProps;
  cyclePreview: InfoStatePreviewViewProps;
  /** Space the native sheets keep under their content. */
  sheetBottomInset?: number;
  testID: string;
}>;
