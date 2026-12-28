import { TrackScreen } from "@shared/analytics-react";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback } from "react";
import { useSelector } from "~/context/hooks";
import { selectKeyRingSession } from "@features/platform-key-ring";
import Activation from ".";
import ActivationModal from "./ActivationModal";
import { useFeature } from "@features/platform-feature-flags";
import {
  RootNavigationComposite,
  StackNavigatorNavigation,
} from "~/components/RootNavigator/types/helpers";
import { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { NavigatorName, ScreenName } from "~/const";
import { hasCompletedOnboardingSelector } from "~/reducers/settings";
import ChooseSyncMethod from "../../screens/Synchronize/ChooseMethod";
import QrCodeMethod from "../../screens/Synchronize/QrCodeMethod";
import { Options, Steps } from "../../types/Activation";
import { AnalyticsPage, useWalletSyncTrackingFlow } from "../../hooks/useLedgerSyncAnalytics";
import PinCodeDisplay from "../../screens/Synchronize/PinCodeDisplay";
import PinCodeInput from "../../screens/Synchronize/PinCodeInput";
import SyncError from "../../screens/Synchronize/SyncError";
import ScannedInvalidQrCode from "../../screens/Synchronize/ScannedInvalidQrCode";
import ScannedOldImportQrCode from "../../screens/Synchronize/ScannedOldImportQrCode";
import { useInitMemberCredentials } from "../../hooks/useInitMemberCredentials";
import { useSyncWithQrCode } from "../../hooks/useSyncWithQrCode";
import { SpecificError } from "../Error/SpecificError";
import { ErrorReason } from "../../hooks/useSpecificError";
import { useCurrentStep } from "../../hooks/useCurrentStep";

type Props = Readonly<{
  navigateToChooseSyncMethod: () => void;
  navigateToQrCodeMethod: () => void;
  navigateToWalletSyncActivationProcess: () => void;
  qrProcess: {
    url: string | null;
    error: Error | null;
    isLoading: boolean;
    pinCode: string | null;
  };
  onQrCodeScanned: () => void;
  currentOption: Options;
  setOption: (option: Options) => void;
  onCreateKey: () => void;
  sizesCodeStepsToContent: boolean;
}>;

const ActivationFlow = ({
  navigateToChooseSyncMethod,
  navigateToQrCodeMethod,
  navigateToWalletSyncActivationProcess,
  qrProcess,
  currentOption,
  setOption,
  onQrCodeScanned,
  onCreateKey,
  sizesCodeStepsToContent,
}: Props) => {
  const { currentStep, setCurrentStep } = useCurrentStep();
  const { hasMemberKey } = useInitMemberCredentials();
  const session = useSelector(selectKeyRingSession);
  const lwmLedgerSyncOptimisation = useFeature("lwmLedgerSyncOptimisation");

  const { handleStart, handleSendDigits, nbDigits } = useSyncWithQrCode();

  const handleQrCodeScanned = (data: string) => {
    onQrCodeScanned();
    if (hasMemberKey) handleStart(data, session);
  };

  const handlePinCodeSubmit = useCallback(
    (input: string) => {
      if (input && nbDigits === input.length) {
        handleSendDigits(input);
      }
    },
    [handleSendDigits, nbDigits],
  );

  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);
  const trackingFlow = useWalletSyncTrackingFlow();
  const { navigate } =
    useNavigation<RootNavigationComposite<StackNavigatorNavigation<BaseNavigatorStackParamList>>>();

  const getScene = () => {
    switch (currentStep) {
      case Steps.Activation:
        return (
          <>
            <TrackScreen category={AnalyticsPage.ActivateLedgerSync} />
            {lwmLedgerSyncOptimisation?.enabled ? (
              <ActivationModal onSyncMethodPress={navigateToChooseSyncMethod} />
            ) : (
              <Activation
                onSyncMethodPress={onCreateKey}
                navigateToChooseSyncMethod={navigateToChooseSyncMethod}
              />
            )}
          </>
        );
      case Steps.ChooseSyncMethod:
        return (
          <>
            <TrackScreen category={AnalyticsPage.ChooseSyncMethod} flow={trackingFlow} />
            <ChooseSyncMethod
              onScanMethodPress={navigateToQrCodeMethod}
              onConnectWithLedgerPress={navigateToWalletSyncActivationProcess}
            />
          </>
        );
      case Steps.QrCodeMethod:
        return (
          <QrCodeMethod
            onQrCodeScanned={handleQrCodeScanned}
            currentOption={currentOption}
            setSelectedOption={setOption}
            qrCodeValue={qrProcess.url}
          />
        );

      case Steps.PinDisplay:
        return qrProcess.pinCode ? (
          <PinCodeDisplay pinCode={qrProcess.pinCode} sizesToContent={sizesCodeStepsToContent} />
        ) : null;

      case Steps.PinInput:
        return nbDigits ? (
          <PinCodeInput
            handleSendDigits={handlePinCodeSubmit}
            nbDigits={nbDigits}
            focusOnMount
            sizesToContent={sizesCodeStepsToContent}
          />
        ) : null;

      case Steps.SyncError:
        return <SyncError tryAgain={navigateToQrCodeMethod} />;

      case Steps.ScannedInvalidQrCode:
        return <ScannedInvalidQrCode tryAgain={navigateToQrCodeMethod} />;

      case Steps.ScannedOldImportQrCode:
        return <ScannedOldImportQrCode tryAgain={navigateToQrCodeMethod} />;

      case Steps.UnbackedError:
        if (!hasCompletedOnboarding) {
          return (
            <SpecificError
              primaryAction={navigateToQrCodeMethod}
              secondaryAction={() => {
                navigate(NavigatorName.BaseOnboarding, {
                  screen: NavigatorName.Onboarding,
                  params: {
                    screen: ScreenName.OnboardingPostWelcomeSelection,
                    params: { userHasDevice: true },
                  },
                });
              }}
              error={ErrorReason.NO_BACKUP_ONBOARDING_QRCODE}
            />
          );
        }
        return <SpecificError primaryAction={onCreateKey} error={ErrorReason.NO_BACKUP} />;

      case Steps.AlreadyBacked:
        return (
          <SpecificError
            primaryAction={() => setCurrentStep(Steps.QrCodeMethod)}
            error={ErrorReason.ALREADY_BACKED_SCAN}
          />
        );

      case Steps.BackedWithDifferentSeeds:
        return (
          <SpecificError
            primaryAction={() => setCurrentStep(Steps.QrCodeMethod)}
            error={ErrorReason.DIFFERENT_BACKUPS}
          />
        );
      default:
        return null;
    }
  };

  return getScene();
};

export default ActivationFlow;
