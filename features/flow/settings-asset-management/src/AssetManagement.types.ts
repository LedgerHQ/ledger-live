import type { SettingsRowProps } from "@features/flow-settings";
import type { AssetManagementRowId } from "./logic/assetManagementRows";
import type { HiddenToken } from "./types";

export type AssetManagementRowViewProps = Readonly<
  Omit<SettingsRowProps, "icon" | "settingId"> & { id: AssetManagementRowId }
>;

export type HiddenTokenViewProps = HiddenToken &
  Readonly<{ showLabel: string; onShow: () => void; testID: string }>;

export type HiddenTokensSheetViewProps = Readonly<{
  isOpen: boolean;
  title: string;
  description: string;
  emptyLabel: string;
  tokens: readonly HiddenTokenViewProps[];
  onClose: () => void;
}>;

export type AssetManagementViewProps = Readonly<{
  rows: readonly AssetManagementRowViewProps[];
  hiddenTokens: HiddenTokensSheetViewProps;
  assetSettings: Readonly<{ isOpen: boolean; onClose: () => void }>;
  testID?: string;
}>;

export type AssetManagementProps = Readonly<{
  testID?: string;
  /** Opens the app's own screen for the asset settings. Without it the section opens its dialog. */
  onOpenAssetSettings?: () => void;
}>;
