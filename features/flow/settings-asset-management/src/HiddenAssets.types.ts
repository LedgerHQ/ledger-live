import type { HiddenTokenViewProps } from "./AssetManagement.types";

export type HiddenAssetsViewProps = Readonly<{
  emptyLabel: string;
  tokens: readonly HiddenTokenViewProps[];
  testID?: string;
}>;

export type HiddenAssetsProps = Readonly<{ testID?: string }>;
