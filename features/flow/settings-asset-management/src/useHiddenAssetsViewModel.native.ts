import { useMemo } from "react";
import type { HiddenTokenViewProps } from "./AssetManagement.types";
import type { HiddenAssetsProps, HiddenAssetsViewProps } from "./HiddenAssets.types";
import { useAssetManagementLabels } from "./copy/useAssetManagementLabels";
import { useAssetManagementSettingsPort } from "./useAssetManagementSettingsPort";

export function useHiddenAssetsViewModel({ testID }: HiddenAssetsProps): HiddenAssetsViewProps {
  const { hiddenTokens, showToken } = useAssetManagementSettingsPort();
  const labels = useAssetManagementLabels();

  const tokens = useMemo<readonly HiddenTokenViewProps[]>(
    () =>
      hiddenTokens.flatMap(group =>
        group.tokens.map(token => ({
          ...token,
          showLabel: labels.hiddenTokens.showToken(token.name),
          onShow: () => showToken(token.id),
          testID: `hidden-token-${token.id}`,
        })),
      ),
    [hiddenTokens, labels, showToken],
  );

  return {
    emptyLabel: labels.hiddenTokens.empty,
    tokens,
    testID,
  };
}
