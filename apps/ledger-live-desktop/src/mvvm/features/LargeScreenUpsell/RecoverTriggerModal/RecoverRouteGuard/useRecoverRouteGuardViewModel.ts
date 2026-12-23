import { useLocation, type Location } from "react-router";
import { useFeature } from "@features/platform-feature-flags";
import {
  isLargeScreenUpsellBannerEnabled,
  isNanoSOnlyWallet,
} from "@features/flow-large-screen-upsell";
import { useSelector } from "LLD/hooks/redux";
import { devicesModelListSelector } from "~/renderer/reducers/settings";
import type { RecoverState } from "~/renderer/screens/recover/Player";

export type RecoverRouteGuardViewProps = Readonly<{
  shouldBlock: boolean;
}>;

export function useRecoverRouteGuardViewModel(): RecoverRouteGuardViewProps {
  const recoverFeature = useFeature("protectServicesDesktop");
  const largeScreenUpsell = useFeature("largeScreenUpsell");
  const devicesModelList = useSelector(devicesModelListSelector);
  const { state }: Location<RecoverState | null> = useLocation();
  const restoreModel = state?.restoreDeviceModelId;
  const setupModel = state?.deviceOnboardingLocation && state.setupDevice?.modelId;
  const activeModel = restoreModel ?? setupModel;
  const shouldBlock = Boolean(
    recoverFeature?.enabled &&
    isNanoSOnlyWallet(activeModel ? [activeModel] : devicesModelList) &&
    isLargeScreenUpsellBannerEnabled(largeScreenUpsell, "recover-page-block-nano-s-only"),
  );

  return { shouldBlock };
}
