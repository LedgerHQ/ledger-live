import { useCallback, useEffect, useMemo, useState } from "react";
import { Steps } from "../../types/Activation";
import {
  AnalyticsButton,
  AnalyticsPage,
  useLedgerSyncAnalytics,
} from "../../hooks/useLedgerSyncAnalytics";
import { useQRCodeHost } from "../../hooks/useQRCodeHost";
import { Options } from "LLM/features/WalletSync/types/Activation";
import { NavigatorName, ScreenName } from "~/const";
import { useNavigation } from "@react-navigation/native";
import { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { WalletSyncNavigatorStackParamList } from "~/components/RootNavigator/types/WalletSyncNavigator";
import { useCurrentStep } from "../../hooks/useCurrentStep";
import { useDispatch, useSelector } from "~/context/hooks";
import { blockPasswordLock } from "~/actions/appstate";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import { openRebornBuyDeviceDrawer } from "~/reducers/rebornBuyDeviceDrawer";
import { closePostOnboardingHubDrawer } from "~/reducers/postOnboardingHubDrawer";
import { useQueuedBottomSheetContext } from "@shared/ui-queued-bottom-sheet";
import { useActivationDeviceIntentStep } from "./useActivationDeviceIntentStep";

type Props = {
  isOpen: boolean;
  startingStep: Steps;
  handleClose: () => void;
  handleNavigate?: () => void;
};

type NavigationProps = BaseComposite<
  StackNavigatorProps<WalletSyncNavigatorStackParamList, ScreenName.WalletSyncActivationProcess>
>;

const useActivationDrawerModel = ({
  isOpen,
  startingStep,
  handleClose,
  handleNavigate = handleClose,
}: Props) => {
  const { onClickTrack } = useLedgerSyncAnalytics();
  const { currentStep, setCurrentStep } = useCurrentStep();
  const { closeAllBottomSheets } = useQueuedBottomSheetContext();

  const dispatch = useDispatch();
  const readOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector);
  const deviceIntentStep = useActivationDeviceIntentStep();

  useEffect(() => {
    setCurrentStep(startingStep);
  }, [startingStep, isOpen, setCurrentStep]);

  const [currentOption, setCurrentOption] = useState<Options>(Options.SCAN);
  const navigation = useNavigation<NavigationProps["navigation"]>();
  const hasCustomHeader = useMemo(() => currentStep === Steps.QrCodeMethod, [currentStep]);
  const hasScrollableInstructions = currentStep === Steps.QrCodeMethod;
  // gorhom remounts the sheet content when its drag changes, which would drop the scan's code request.
  const keepsFlowMountedAfterScan = currentStep === Steps.PinInput;
  const enableContentPanningGesture = !hasScrollableInstructions && !keepsFlowMountedAfterScan;
  const canGoBack = useMemo(
    () => currentStep === Steps.ChooseSyncMethod && startingStep === Steps.Activation,
    [currentStep, startingStep],
  );

  const getPreviousStep = useCallback(
    (step: Steps): Steps => {
      switch (step) {
        case Steps.ChooseSyncMethod:
          return Steps.Activation;
        case Steps.QrCodeMethod:
          return Steps.ChooseSyncMethod;
        default:
          return startingStep;
      }
    },
    [startingStep],
  );

  const navigateToChooseSyncMethod = () => setCurrentStep(Steps.ChooseSyncMethod);

  const navigateToQrCodeMethod = () => {
    onClickTrack({
      button: AnalyticsButton.ScanQRCode,
      page: AnalyticsPage.ChooseSyncMethod,
    });

    dispatch(blockPasswordLock(true));
    setCurrentStep(Steps.QrCodeMethod);
  };

  const onQrCodeScanned = () => setCurrentStep(Steps.PinInput);

  const goBackToPreviousStep = () => setCurrentStep(getPreviousStep(currentStep));

  const resetDrawer = () => {
    dispatch(blockPasswordLock(false));
    setCurrentStep(startingStep);
    setCurrentOption(Options.SCAN);
  };

  const navigateToWalletSyncActivationProcess = () => {
    resetDrawer();
    handleNavigate();
    closeAllBottomSheets();
    dispatch(closePostOnboardingHubDrawer());
    if (deviceIntentStep.isEnabled) {
      deviceIntentStep.start();
      return;
    }
    navigation.navigate(NavigatorName.WalletSync, {
      screen: ScreenName.WalletSyncActivationProcess,
    });
  };

  const onCloseDrawer = () => {
    resetDrawer();
    handleClose();
  };

  const onCreateKey = () => {
    if (readOnlyModeEnabled) {
      onCloseDrawer();
      closeAllBottomSheets();
      dispatch(openRebornBuyDeviceDrawer());
    } else {
      navigateToWalletSyncActivationProcess();
    }
  };

  const { url, error, isLoading, pinCode } = useQRCodeHost({
    currentOption,
  });

  return {
    isOpen,
    hasCustomHeader,
    enableContentPanningGesture,
    canGoBack,
    navigateToChooseSyncMethod,
    navigateToQrCodeMethod,
    onQrCodeScanned,
    onCloseDrawer,
    handleClose,
    goBackToPreviousStep,
    qrProcess: { url, error, isLoading, pinCode },
    currentOption,
    setCurrentOption,
    onCreateKey,
    navigateToWalletSyncActivationProcess,
    deviceIntentStepElement: deviceIntentStep.element,
  };
};

export default useActivationDrawerModel;
