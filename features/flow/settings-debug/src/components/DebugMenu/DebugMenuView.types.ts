import type { ReactNode } from "react";
import type { SettingsRowProps } from "@features/flow-settings";
import type { DebugIconKey } from "../../model/debugCatalog";
import type { DebugMenuLayout } from "../../model/debugVocabulary";

export type DebugMenuRowViewProps = Readonly<
  Omit<SettingsRowProps, "icon"> & { id: string; iconKey: DebugIconKey }
>;

export type DebugMenuTileViewProps = Readonly<{
  id: string;
  iconKey: DebugIconKey;
  title: string;
  onSelect: () => void;
  testID: string;
}>;

export type DebugMenuHeaderViewProps = Readonly<{
  title: string;
  backLabel: string;
  onBack: () => void;
}>;

export type DebugMenuSearchViewProps = Readonly<{
  value: string;
  placeholder: string;
  emptyLabel?: string;
  onChange: (value: string) => void;
}>;

export type DebugMenuLayoutViewProps = Readonly<{
  value: DebugMenuLayout;
  gridLabel: string;
  listLabel: string;
  onChange: (layout: DebugMenuLayout) => void;
}>;

export type DebugMenuViewProps = Readonly<{
  rows: readonly DebugMenuRowViewProps[];
  tiles?: readonly DebugMenuTileViewProps[];
  /** @platform web Native shows the title in the navigation header. */
  header?: DebugMenuHeaderViewProps;
  search?: DebugMenuSearchViewProps;
  /** @platform web Only desktop offers the choice between tiles and rows. */
  layout?: DebugMenuLayoutViewProps;
  children?: ReactNode;
  testID?: string;
}>;
