import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useModularDrawerConfiguration } from "@ledgerhq/live-common/modularDrawer/hooks/useModularDrawerConfiguration";
import {
  modularDialogAreCurrenciesFilteredSelector,
  modularDialogConfigurationSelector,
  modularDialogCurrenciesSelector,
  modularDialogFlowSelector,
  modularDialogIsOpenSelector,
  modularDialogOnAccountSelectedSelector,
  modularDialogUiUseCaseSelector,
  resetModularDialogState,
} from "~/renderer/reducers/modularDialog";
import { getCurrentTrackingPage, track } from "@shared/analytics";
import { getModularDialogStepHeading } from "./hooks/getModularDialogStepHeading";
import { shouldAwaitAccountAutoSkip } from "./hooks/shouldAwaitAccountAutoSkip";
import { useHasAccountsForAsset } from "./hooks/useHasAccountsForAsset";
import { useModularDialogNavigation } from "./hooks/useModularDialogNavigation";
import { useModularDialogRemoteData } from "./hooks/useModularDialogRemoteData";
import { useNetworkHelp } from "./hooks/useNetworkHelp";
import { MODULAR_DIALOG_STEP } from "./types";

type UseModularDialogFlowViewModelParams = Readonly<{
  onClose?: () => void;
}>;

export function useModularDialogFlowViewModel({ onClose }: UseModularDialogFlowViewModelParams) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { currentStep, navigationDirection, goToStep, setCurrentStep } =
    useModularDialogNavigation();
  const flow = useSelector(modularDialogFlowSelector);
  const isOpen = useSelector(modularDialogIsOpenSelector);
  const onAccountSelected = useSelector(modularDialogOnAccountSelectedSelector);
  const dialogConfiguration = useSelector(modularDialogConfigurationSelector);
  const uiUseCase = useSelector(modularDialogUiUseCaseSelector);
  const currencyIds = useSelector(modularDialogCurrenciesSelector);
  const areCurrenciesFiltered = useSelector(modularDialogAreCurrenciesFilteredSelector);

  const handleClose = useCallback(() => {
    track("button_clicked", {
      button: "Close",
      flow,
      page: getCurrentTrackingPage(),
    });
    onClose?.();
  }, [flow, onClose]);

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(MODULAR_DIALOG_STEP.ASSET_SELECTION);

      return () => {
        dispatch(resetModularDialogState());
      };
    }
  }, [dispatch, isOpen, setCurrentStep]);

  const {
    queryError,
    refetch,
    loadingStatus,
    assetsToDisplay,
    disabledAssetIds,
    networksToDisplay,
    selectableNetworkIds,
    selectedAsset,
    selectedNetwork,
    handleAssetSelected,
    handleNetworkSelected,
    handleBack,
    loadNext,
    assetsSorted,
  } = useModularDialogRemoteData({
    currentStep,
    goToStep,
  });

  const { assetsConfiguration, networkConfiguration } = useModularDrawerConfiguration(
    "lldModularDrawer",
    dialogConfiguration,
  );
  const hasAccounts = useHasAccountsForAsset(selectedAsset);
  const isAwaitingAutoSkip = shouldAwaitAccountAutoSkip({
    areCurrenciesFiltered,
    currencyIds,
    currentStep,
    hasError: queryError !== undefined,
    assetsSorted,
  });
  const displayStep = isAwaitingAutoSkip ? MODULAR_DIALOG_STEP.ACCOUNT_SELECTION : currentStep;

  const accountSelectionDescription =
    displayStep === MODULAR_DIALOG_STEP.ACCOUNT_SELECTION && selectedNetwork?.name && !hasAccounts
      ? t("dialogs.selectAccount.description", {
          network: selectedNetwork.name,
        })
      : undefined;

  const networkHelp = useNetworkHelp(flow, displayStep, selectedAsset?.name ?? "");

  const { titleKey, descriptionKey } = getModularDialogStepHeading(
    displayStep,
    uiUseCase,
    hasAccounts,
  );

  return {
    assetsConfiguration,
    assetsSorted,
    assetsToDisplay,
    currentStep,
    description: descriptionKey ? t(descriptionKey) : accountSelectionDescription,
    disabledAssetIds,
    displayStep,
    queryError,
    handleAssetSelected,
    handleBack,
    handleClose,
    handleNetworkSelected,
    isAwaitingAutoSkip,
    isOpen,
    loadNext,
    loadingStatus,
    navigationDirection,
    networkConfiguration,
    networkHelp,
    networksToDisplay,
    onAccountSelected,
    refetch,
    selectableNetworkIds,
    selectedAsset,
    selectedNetwork,
    title: t(titleKey),
    uiUseCase,
  };
}
