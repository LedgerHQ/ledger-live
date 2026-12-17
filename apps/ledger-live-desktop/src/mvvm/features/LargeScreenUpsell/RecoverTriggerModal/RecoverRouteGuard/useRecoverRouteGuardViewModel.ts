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
  const setupModel = state?.deviceOnboardingLocation && state.setupDevice?.modelId;
  const shouldBlock = Boolean(
    recoverFeature?.enabled &&
    isNanoSOnlyWallet(setupModel ? [setupModel] : devicesModelList) &&
    isLargeScreenUpsellBannerEnabled(largeScreenUpsell, "recover-page-block-nano-s-only"),
  );

  return { shouldBlock };
}
