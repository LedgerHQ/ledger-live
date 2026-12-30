import { track } from "@shared/analytics";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQRCodeHost } from "LLM/features/WalletSync/hooks/useQRCodeHost";
import { Options, Steps } from "LLM/features/WalletSync/types/Activation";
import { NavigatorName, ScreenName } from "~/const";
import { useNavigation } from "@react-navigation/native";
import { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { WalletSyncNavigatorStackParamList } from "~/components/RootNavigator/types/WalletSyncNavigator";
import { useCurrentStep } from "LLM/features/WalletSync/hooks/useCurrentStep";
import { blockPasswordLock } from "~/actions/appstate";
import { useSelector, useDispatch } from "~/context/hooks";
import { selectIsLedgerSyncActive } from "@domain/entity-key-ring";
import { useFeature } from "@features/platform-feature-flags";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import { useModularDrawerController } from "LLM/features/ModularDrawer";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import { TokenCurrency } from "@domain/entity-currency-token";
import { useActivationDeviceIntentStep } from "LLM/features/WalletSync/screens/Activation/useActivationDeviceIntentStep";

type AddAccountDrawerProps = {
  isOpened: boolean;
  onClose: () => void;
  currency?: CryptoCurrency | TokenCurrency | null;
};

type NavigationProps = BaseComposite<
  StackNavigatorProps<WalletSyncNavigatorStackParamList, ScreenName.WalletSyncActivationProcess>
>;

const useAddAccountViewModel = ({ isOpened, onClose, currency }: AddAccountDrawerProps) => {
  const dispatch = useDispatch();
  const { currentStep, setCurrentStep } = useCurrentStep();
  const isLedgerSyncActive = useSelector(selectIsLedgerSyncActive);
  const ledgerSyncOptimisationFlag = useFeature("lwmLedgerSyncOptimisation");
  const { openDrawer } = useModularDrawerController();
  const deviceIntentStep = useActivationDeviceIntentStep();

  const walletSyncFeatureFlag = useFeature("llmWalletSync");
  const isReadOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector);

  const shouldOpenModularDrawerDirectly = ledgerSyncOptimisationFlag?.enabled && isLedgerSyncActive;
  const hasOnlyLedgerDeviceMethod = !isReadOnlyModeEnabled && !walletSyncFeatureFlag?.enabled;
  const skipMethodSelection = shouldOpenModularDrawerDirectly || hasOnlyLedgerDeviceMethod;

  useEffect(() => {
    if (isOpened && skipMethodSelection) {
      const currenciesToUse = currency ? [currency.id] : undefined;
      openDrawer({
        currencies: currenciesToUse,
        areCurrenciesFiltered: currenciesToUse?.length === 1,
        enableAccountSelection: false,
        flow: "add_account",
        source: "add_account_drawer",
      });
      onClose();
    }
  }, [isOpened, skipMethodSelection, currency, openDrawer, onClose]);

  const startingStep = useMemo(
    () => (shouldOpenModularDrawerDirectly ? Steps.ChooseSyncMethod : Steps.AddAccountMethod),
    [shouldOpenModularDrawerDirectly],
  );
  const [currentOption, setCurrentOption] = useState<Options>(Options.SCAN);
  const navigateToChooseSyncMethod = () => {
    dispatch(blockPasswordLock(true)); // Avoid Background on Android
    setCurrentStep(Steps.ChooseSyncMethod);
  };
  const navigateToQrCodeMethod = () => {
    dispatch(blockPasswordLock(true)); // Avoid Background on Android
    setCurrentStep(Steps.QrCodeMethod);
  };
  const navigation = useNavigation<NavigationProps["navigation"]>();
  const onGoBack = () => setCurrentStep(getPreviousStep(currentStep));

  useEffect(() => {
    setCurrentStep(startingStep);
  }, [isOpened, setCurrentStep, startingStep]);

  const reset = () => {
    dispatch(blockPasswordLock(false));
    setCurrentStep(startingStep);
    setCurrentOption(Options.SCAN);
  };

  const getPreviousStep = useCallback(
    (step: Steps): Steps => {
      switch (step) {
        case Steps.QrCodeMethod:
          return Steps.ChooseSyncMethod;
        case Steps.ChooseSyncMethod:
          return startingStep;
        default:
          return startingStep;
      }
    },
    [startingStep],
  );

  const trackButtonClick = useCallback((button: string) => {
    track("button_clicked", {
      button,
      drawer: "AddAccountsModal",
    });
  }, []);

  const onCloseAddAccountDrawer = () => {
    trackButtonClick("Close 'x'");
    onClose();
    reset();
  };

  const { url, error, isLoading, pinCode } = useQRCodeHost({
    currentOption,
  });

  // One sheet at a time: this drawer closes, then the device step opens over the screen.
  const startDeviceIntentStep = () => {
    onClose();
    reset();
    deviceIntentStep.start();
  };

  const onCreateKey = () => {
    if (deviceIntentStep.isEnabled) {
      startDeviceIntentStep();
      return;
    }
    navigation.navigate(NavigatorName.WalletSync, {
      screen: ScreenName.WalletSyncActivationProcess,
    });
  };

  const onQrCodeScanned = () => setCurrentStep(Steps.PinInput);

  return {
    isAddAccountDrawerVisible: isOpened && !skipMethodSelection,
    onCloseAddAccountDrawer,
    navigateToQrCodeMethod,
    navigateToChooseSyncMethod,
    setCurrentOption,
    currentOption,
    onQrCodeScanned,
    onGoBack,
    qrProcess: {
      url,
      error,
      isLoading,
      pinCode,
    },
    onCreateKey,
    onConnectWithLedger: deviceIntentStep.isEnabled ? startDeviceIntentStep : undefined,
    deviceIntentStepElement: deviceIntentStep.element,
  };
};

export default useAddAccountViewModel;
