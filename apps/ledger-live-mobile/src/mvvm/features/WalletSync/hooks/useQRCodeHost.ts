import { useEffect, useState } from "react";
import { useLedgerSyncPairingHost } from "@features/platform-ledger-sync";
import { useWalletSyncTrackingFlow } from "./useLedgerSyncAnalytics";
import { useKeyRingClient } from "./useKeyRingClient";
import { Options, Steps } from "../types/Activation";
import { useNavigation } from "@react-navigation/native";
import { NavigatorName, ScreenName } from "~/const";
import { useInstanceName } from "./useInstanceName";
import { useCurrentStep } from "./useCurrentStep";

interface Props {
  currentOption: Options;
}

export function useQRCodeHost({ currentOption }: Props) {
  const { currentStep, setCurrentStep } = useCurrentStep();
  const client = useKeyRingClient();
  const memberName = useInstanceName();
  const [pinCode, setPinCode] = useState<string | null>(null);
  const navigation = useNavigation();
  const trackingFlow = useWalletSyncTrackingFlow();

  const {
    url,
    error,
    isLoading,
    start: startQRCodeProcessing,
  } = useLedgerSyncPairingHost({
    client,
    memberName,
    startBinding: "member-key",
    notifyPaired: "after-members-refresh",
    onDisplayDigits: digits => {
      setPinCode(digits);
      setCurrentStep(Steps.PinDisplay);
    },
    onPaired: () =>
      navigation.navigate(NavigatorName.WalletSync, {
        screen: ScreenName.WalletSyncLoading,
        params: {
          created: false,
        },
      }),
    onDigitsCleared: () => setPinCode(null),
    getActivatedEventProperties: () => ({ flow: trackingFlow }),
    onFailure: ({ outcome }) => {
      switch (outcome) {
        case "invalid-code":
        case "retry-qr":
          setCurrentStep(Steps.SyncError);
          break;
        case "unbacked":
          setCurrentStep(Steps.UnbackedError);
          break;
        case "already-member":
          setCurrentStep(Steps.QrCodeMethod);
          break;
      }
    },
  });

  useEffect(() => {
    if (currentStep === Steps.QrCodeMethod && currentOption === Options.SHOW_QR) {
      startQRCodeProcessing();
    }
  }, [currentOption, currentStep, startQRCodeProcessing]);

  return {
    url,
    error,
    isLoading,
    startQRCodeProcessing,
    pinCode,
  };
}
