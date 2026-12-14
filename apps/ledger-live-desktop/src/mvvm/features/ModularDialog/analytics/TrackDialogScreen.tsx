import React, { useMemo } from "react";
import { TrackScreen } from "@shared/analytics-react";
import { toTrackingFlow } from "@features/flow-receive";
import { ModularDialogEventName } from "./modularDialog.types";
import { EnhancedModularDrawerConfiguration } from "@ledgerhq/live-common/wallet-api/ModularDrawer/types";
import { formatAssetsConfig, formatNetworksConfig } from "./utils";
import { useSelector } from "LLD/hooks/redux";
import {
  modularDialogFlowSelector,
  modularDialogSourceSelector,
} from "~/renderer/reducers/modularDialog";

interface TrackDialogScreenProps<T extends ModularDialogEventName> {
  page: T;
  formatNetworkConfig?: boolean;
  formatAssetConfig?: boolean;
  assetsConfig?: EnhancedModularDrawerConfiguration["assets"];
  networksConfig?: EnhancedModularDrawerConfiguration["networks"];
}

const TrackDialogScreen = <T extends ModularDialogEventName>({
  page,
  formatNetworkConfig,
  formatAssetConfig,
  assetsConfig,
  networksConfig,
}: TrackDialogScreenProps<T>) => {
  const source = useSelector(modularDialogSourceSelector);
  const flow = useSelector(modularDialogFlowSelector);

  const analyticsParams = useMemo(() => {
    return {
      source,
      flow: toTrackingFlow(flow),
      ...(formatAssetConfig && { asset_component_features: formatAssetsConfig(assetsConfig) }),
      ...(formatNetworkConfig && {
        network_component_features: formatNetworksConfig(networksConfig),
      }),
    };
  }, [source, flow, formatAssetConfig, assetsConfig, formatNetworkConfig, networksConfig]);

  return <TrackScreen category={page} {...analyticsParams} />;
};

export default React.memo(TrackDialogScreen);
