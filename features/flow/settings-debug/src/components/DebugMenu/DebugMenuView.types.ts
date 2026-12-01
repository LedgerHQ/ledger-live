import type { SettingsRowProps } from "@features/flow-settings";
import type { DebugIconKey } from "../../model/debugCatalog";

export type DebugMenuRowViewProps = Readonly<
  Omit<SettingsRowProps, "icon"> & { id: string; iconKey: DebugIconKey }
>;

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

export type DebugMenuViewProps = Readonly<{
  rows: readonly DebugMenuRowViewProps[];
  /** @platform web Native shows the title in the navigation header. */
  header?: DebugMenuHeaderViewProps;
  search?: DebugMenuSearchViewProps;
  testID?: string;
}>;
