import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  Source,
  useTouchScreenOnboardingUpsellPath,
  useUpsellPath,
} from "@ledgerhq/live-common/hooks/recoverFeatureFlag";
import { addPostOnboardingAction } from "@ledgerhq/live-common/postOnboarding/actions";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import type { FirmwareCheck } from "@features/platform-device-onboarding";
import { useFeature } from "@features/platform-feature-flags";
import { track } from "@shared/analytics";
import { useDispatch } from "LLD/hooks/redux";
import {
  setHasBeenUpsoldRecover,
  setHasRedirectedToPostOnboarding,
} from "~/renderer/actions/settings";
import { touchScreenDeviceModelIds } from "~/renderer/hooks/useAutoRedirectToPostOnboarding/useOpenRecoverCallback";
import type { RecoverState } from "~/renderer/screens/recover/Player";
import { useRecoverNewSeedOpen } from "../components/RecoverNewSeedRoutes";
import { completeSeededOnboarding } from "../utils/completeSeededOnboarding";

const recoverDeferredEvent = "recover_deferred_from_new_seed";
const recoverDeferredPage = "Recover new seed";

type Input = Readonly<{
  funnel: UnseededFunnel | null;
  firmwareKind?: FirmwareCheck["kind"] | null;
  device: Device | null;
  wasReadOnlyAtEntry: boolean;
  onContinue: () => void;
}>;

export function useRecoverNewSeedActions({
  funnel,
  firmwareKind = null,
  device,
  wasReadOnlyAtEntry,
  onContinue,
}: Input) {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const isOpen = useRecoverNewSeedOpen();
  const recoverFeature = useFeature("protectServicesDesktop");
  const showsDetail = useFeature("recoverDetailedDrawerOnboarding")?.enabled === true;
  const touchScreenPath = useTouchScreenOnboardingUpsellPath(
    recoverFeature,
    Source.LLD_ONBOARDING_24,
  );
  const upsellPath = useUpsellPath(recoverFeature);
  const isTouchScreen = device !== null && touchScreenDeviceModelIds.includes(device.modelId);
  const recoverPath = isTouchScreen ? touchScreenPath : upsellPath;

  const [deviceSaved, setDeviceSaved] = useState(false);
  const savedRef = useRef(false);
  const awaitingReturn = useRef(false);

  useEffect(() => {
    if (isOpen || !awaitingReturn.current) return;
    awaitingReturn.current = false;
    onContinue();
  }, [isOpen, onContinue]);

  const finishPitch = useCallback(
    (exit: "open" | "close") => {
      if (savedRef.current) return;
      savedRef.current = true;
      setDeviceSaved(true);
      completeSeededOnboarding({
        dispatch,
        device,
        wasReadOnlyAtEntry,
        setsOnboardingUseCase: false,
      });
      dispatch(setHasBeenUpsoldRecover(true));
      const completion = {
        newSeedCompletion: { wasReadOnlyAtEntry, funnel, firmwareKind },
        setupDevice: device ?? undefined,
      };
      if (exit === "close" || !recoverPath) {
        if (exit === "close" && wasReadOnlyAtEntry) {
          dispatch(setHasRedirectedToPostOnboarding(true));
        }
        navigate(location, { replace: true, state: { ...location.state, ...completion } });
        onContinue();
        return;
      }
      awaitingReturn.current = true;
      const state: RecoverState = {
        ...completion,
        deviceOnboardingLocation: location,
        deviceId: device?.deviceId,
      };
      navigate(recoverPath, { state, replace: true });
    },
    [
      device,
      dispatch,
      firmwareKind,
      funnel,
      location,
      navigate,
      onContinue,
      recoverPath,
      wasReadOnlyAtEntry,
    ],
  );
  const openRecover = useCallback(() => finishPitch("open"), [finishPitch]);
  const closePitch = useCallback(() => finishPitch("close"), [finishPitch]);

  const remindLater = useCallback(() => {
    dispatch(addPostOnboardingAction({ actionId: PostOnboardingActionId.recover }));
    track(recoverDeferredEvent, { ...funnel?.props, page: recoverDeferredPage });
    onContinue();
  }, [dispatch, funnel, onContinue]);

  return { showsDetail, openRecover, closePitch, remindLater, deviceSaved };
}
