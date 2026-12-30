import { ExchangeRate, ExchangeSwap } from "@ledgerhq/live-common/exchange/swap/types";
import { Transaction } from "@ledgerhq/live-common/generated/types";
import type { AppRequest } from "@ledgerhq/live-common/hw/actions/app";
import type { Action, Device } from "@ledgerhq/live-common/hw/actions/types";
import { AppAndVersion, DeviceDeprecationRules } from "@ledgerhq/live-common/hw/connectApp";
import { Flex, Icons, Text } from "@ledgerhq/native-ui";
import { TokenCurrency } from "@domain/entity-currency-token";
import type { AccountLike, AnyMessage, DeviceInfo } from "@ledgerhq/types-live";
import { useNavigation, useTheme } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { useTranslation } from "~/context/Locale";
import { useSelector, useDispatch } from "~/context/hooks";
import { useTheme as useThemeFromStyledComponents } from "styled-components/native";
import { setLastSeenDeviceInfo } from "~/actions/settings";
import type { ReadOnlyModeExitSource } from "@features/platform-device-onboarding-analytics";
import { useExitReadOnlyModeOnDeviceConnected } from "~/hooks/useExitReadOnlyModeOnDeviceConnected";
import { useTrackAddAccountFlow } from "~/analytics/hooks/useTrackAddAccountFlow";
import { useTrackLedgerSyncFlow } from "~/analytics/hooks/useTrackLedgerSyncFlow";
import { useTrackMyLedgerSectionEvents } from "~/analytics/hooks/useTrackMyLedgerEvents";
import { useTrackReceiveFlow } from "~/analytics/hooks/useTrackReceiveFlow";
import { TermsProviders } from "~/components/TermsFooter";
import { useTrackSendFlow } from "~/analytics/hooks/useTrackSendFlow";
import { useTrackSwapFlow } from "~/analytics/hooks/useTrackSwapFlow";
import { HOOKS_TRACKING_LOCATIONS } from "~/analytics/hooks/variables";
import { settingsStoreSelector } from "~/reducers/settings";
import { walletSelector } from "~/reducers/wallet";
import { LedgerError } from "~/types/error";
import { PartialNullable } from "~/types/helpers";
import SkipLock from "../behaviour/SkipLock";
import DeviceActionProgress from "../DeviceActionProgress";
import ModalLock from "../ModalLock";
import PreventNativeBack from "../PreventNativeBack";
import { RootStackParamList } from "../RootNavigator/types/RootNavigator";
import ValidateMessageOnDevice from "../ValidateMessageOnDevice";
import ValidateOnDevice from "../ValidateOnDevice";
import ValidateRawOnDevice from "../ValidateRawOnDevice";
import {
  AutoRepair,
  LoadingAppInstall,
  renderAllowLanguageInstallation,
  renderAllowManager,
  renderAllowOpeningApp,
  renderAllowRemoveCustomLockscreen,
  renderBootloaderStep,
  ConnectYourDevice,
  renderDeviceNotOnboarded,
  renderError,
  renderExchange,
  renderInWrongAppForAccount,
  renderLoading,
  renderRequestQuitApp,
  renderRequiresAppInstallation,
  renderWarningOutdated,
  RequiredFirmwareUpdate,
  NanoSNotSupportedComponent,
  UnsupportedFeatureComponent,
} from "./rendering";
import { useStuckDeviceActionHint } from "../StuckDeviceActionHint/useStuckDeviceActionHint";
import { ThorSwapIncompatibility } from "./ThorSwapIncompatibility";
import type { WalletState } from "~/reducers/wallet";
import { DeviceId, identitiesSlice } from "@domain/entity-client-identity";
import { SettingsState } from "~/reducers/types";
import { Theme } from "~/colors";
import { useTrackTransactionChecksFlow } from "~/analytics/hooks/useTrackTransactionChecksFlow";
import { useTrackDmkErrorsEvents } from "~/analytics/hooks/useTrackDmkErrorsEvents";
import {
  DeviceDeprecationScreen,
  DeviceDeprecationScreens,
} from "./Screen/DeviceDeprecationScreen";
import { DeviceModelId, getDeviceModel } from "@ledgerhq/devices";
import { FlowName, getCurrencyName, getFlowName } from "./utils";
import { useFeature } from "@features/platform-feature-flags";
import { BootloaderDiscovered } from "LLM/features/OsUpdate/components/BootloaderDiscovered";

export type Status = PartialNullable<{
  appAndVersion: AppAndVersion;
  device: Device;
  unresponsive: boolean;
  isLocked: boolean;
  error: LedgerError;
  isLoading: boolean;
  allowManagerRequested: boolean;
  allowRenamingRequested: boolean;
  requestQuitApp: boolean;
  deviceInfo: DeviceInfo;
  deviceId: DeviceId | null | undefined;
  requestOpenApp: string;
  allowOpeningRequestedWording: string;
  requiresAppInstallation: {
    appName: string;
    appNames: string[];
  };
  inWrongDeviceForAccount: {
    accountName: string;
  };
  onRetry: () => void;
  repairModalOpened: {
    auto: boolean;
  };
  onAutoRepair: () => void;
  closeRepairModal: () => void;
  deviceSignatureRequested: boolean;
  deviceStreamingProgress: number;
  displayUpgradeWarning: boolean;
  passWarning: () => void;
  installingLanguage: boolean;
  languageInstallationRequested: boolean;
  imageRemoveRequested: boolean;
  signMessageRequested: AnyMessage;
  allowOpeningGranted: boolean;
  completeExchangeStarted: boolean;
  completeExchangeResult: Transaction;
  completeExchangeError: Error;
  installingApp: boolean;
  progress: number;
  listingApps: boolean;
  amountExpectedTo: string;
  estimatedFees: string;
  imageLoadRequested: boolean;
  loadingImage: boolean;
  imageLoaded: boolean;
  imageCommitRequested: boolean;
  transactionChecksOptInTriggered: boolean;
  transactionChecksOptIn: boolean;
  deviceDeprecationRules?: DeviceDeprecationRules;
}>;

// Result keys that mean the action failed, as returned by `mapResult` of the device actions.
const ERROR_PAYLOAD_KEYS = ["completeExchangeError", "transactionSignError"] as const;

type Props<H extends Status, P> = {
  onResult?: (_: NonNullable<P>) => Promise<void> | void;
  onError?: (_: Error) => Promise<void> | void;
  onOpenManager?: () => void;
  renderOnResult?: (_: P) => React.JSX.Element | null;
  status: H;
  device: Device;
  payload?: P | null;
  onSelectDeviceLink?: () => void;
  analyticsPropertyFlow?: string;
  location?: HOOKS_TRACKING_LOCATIONS;
  onClose?: () => void;
  renderExchangeConfirmation?: () => React.JSX.Element;
  /** Source reported when this action leaves read-only mode. Defaults to `device_connection`. */
  readOnlyModeExitSource?: ReadOnlyModeExitSource;
  /** If true, this action leaves read-only mode as is, for flows that clear it themselves. */
  keepReadOnlyMode?: boolean;
  /** Set to false when this action can succeed with a non-onboarded device. */
  allowSuccessFallback?: boolean;
};

export default function DeviceAction<R, H extends Status, P>({
  action,
  request,
  device: selectedDevice,
  location,
  ...props
}: Omit<Props<H, P>, "status"> & {
  action: Action<R, H, P>;
  request: R;
}): React.JSX.Element {
  const status = action?.useHook(selectedDevice, request);
  const payload = action?.mapResult(status);

  return (
    <DeviceActionDefaultRendering
      device={selectedDevice}
      status={status}
      request={request}
      payload={payload}
      location={location}
      {...props}
    />
  );
}

export function DeviceActionDefaultRendering<R, H extends Status, P>({
  onResult,
  onError,
  onOpenManager,
  device: selectedDevice,
  renderOnResult,
  onSelectDeviceLink,
  analyticsPropertyFlow = "unknown",
  status,
  request,
  payload,
  location,
  onClose,
  renderExchangeConfirmation,
  readOnlyModeExitSource = "device_connection",
  keepReadOnlyMode = false,
  allowSuccessFallback = true,
}: Props<H, P> & {
  request?: R;
}): React.JSX.Element | null {
  const { colors, dark } = useTheme();
  const { colors: colorsFromStyled } = useThemeFromStyledComponents();

  const llmNanoSDeprecation = useFeature("llmNanoSDeprecation");
  const isLdmkOsUpdatesEnabled = useFeature("ldmkOsUpdates")?.enabled ?? false;
  const dispatch = useDispatch();
  const theme: "dark" | "light" = dark ? "dark" : "light";
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    appAndVersion,
    device,
    unresponsive,
    isLocked,
    error,
    isLoading,
    allowManagerRequested,
    allowRenamingRequested,
    requestQuitApp,
    deviceInfo,
    deviceId,
    requestOpenApp,
    allowOpeningRequestedWording,
    requiresAppInstallation,
    inWrongDeviceForAccount,
    onRetry,
    repairModalOpened,
    onAutoRepair,
    closeRepairModal,
    deviceSignatureRequested,
    deviceStreamingProgress,
    displayUpgradeWarning,
    passWarning,
    installingLanguage,
    languageInstallationRequested,
    imageRemoveRequested,
    signMessageRequested,
    allowOpeningGranted,
    completeExchangeStarted,
    completeExchangeResult,
    completeExchangeError,
    installingApp,
    progress,
    listingApps,
    transactionChecksOptInTriggered,
    transactionChecksOptIn,
    deviceDeprecationRules,
  } = status;

  const [hasDisplayDeprecateWarning, setHasDisplayDeprecateWarning] = useState(false);

  useTrackMyLedgerSectionEvents({
    location: location === HOOKS_TRACKING_LOCATIONS.myLedgerDashboard ? location : undefined,
    device: selectedDevice,
    allowManagerRequested,
    allowRenamingRequested,
    imageRemoveRequested,
    error,
  });

  useTrackReceiveFlow({
    location: location === HOOKS_TRACKING_LOCATIONS.receiveFlow ? location : undefined,
    device: selectedDevice,
    requestOpenApp,
    inWrongDeviceForAccount,
    error,
    isLocked,
  });

  useTrackSendFlow({
    location: location === HOOKS_TRACKING_LOCATIONS.sendFlow ? location : undefined,
    device: selectedDevice,
    requestOpenApp,
    error,
    isLocked,
  });

  useTrackAddAccountFlow({
    location: location === HOOKS_TRACKING_LOCATIONS.addAccount ? location : undefined,
    device: selectedDevice,
    requestOpenApp,
    allowOpeningGranted,
    error,
  });

  useTrackLedgerSyncFlow({
    location: location === HOOKS_TRACKING_LOCATIONS.ledgerSyncFlow ? location : undefined,
    device: selectedDevice,
    allowManagerRequested,
    inWrongDeviceForAccount,
    requestOpenApp,
    isLocked,
    error,
  });

  useTrackSwapFlow({
    location: location === HOOKS_TRACKING_LOCATIONS.swapFlow ? location : undefined,
    device: selectedDevice,
    requestOpenApp,
    isLocked,
    inWrongDeviceForAccount,
    error,
  });

  useTrackTransactionChecksFlow({
    location,
    device: selectedDevice,
    deviceInfo,
    appAndVersion,
    transactionChecksOptInTriggered,
    transactionChecksOptIn,
  });

  useTrackDmkErrorsEvents({ error });

  // Stuck device-action hint: surfaced after 10s of being in a loading
  // state without an error. The timer naturally resets whenever this
  // component unmounts or `error` flips truthy.
  const showStuckHint = useStuckDeviceActionHint(!error);

  // Add deviceId to identities store when detected
  useEffect(() => {
    if (deviceId) {
      dispatch(identitiesSlice.actions.addDeviceId(deviceId));
    }
  }, [dispatch, deviceId]);

  useEffect(() => {
    if (deviceInfo && device) {
      dispatch(
        setLastSeenDeviceInfo({
          modelId: device!.modelId,
          deviceInfo,
          apps: [],
        }),
      );
    }
  }, [dispatch, device, deviceInfo]);

  const isPendingSignMessagePayload =
    typeof payload === "object" && payload !== null && "signature" in payload && !payload.signature;
  // Error results (e.g. a failed transport opening) are returned as payloads without a success key.
  const isErrorPayload =
    typeof payload === "object" &&
    payload !== null &&
    ERROR_PAYLOAD_KEYS.some(key => key in payload);
  const isSuccess =
    ("opened" in status && Boolean(status.opened)) ||
    (Boolean(payload) && !isPendingSignMessagePayload && !isErrorPayload);

  // A successful payload also ends read-only mode, for actions that never report `deviceInfo`.
  useExitReadOnlyModeOnDeviceConnected({
    device,
    deviceInfo,
    isSuccess,
    allowSuccessFallback,
    readOnlyModeExitSource,
    keepReadOnlyMode,
  });

  useEffect(() => {
    if (error && onError) {
      onError(error);
    }
  }, [error, onError]);

  const walletState = useSelector(walletSelector);
  const settingsState = useSelector(settingsStoreSelector);

  const currencyName: string = getCurrencyName(request);
  if (deviceDeprecationRules && request) {
    const { clearSigningScreenRules, warningScreenRules, errorScreenRules, date, modelId } =
      deviceDeprecationRules;
    const currentFlow = getFlowName(location, request);
    const skippedDeprecations = settingsState.deprecationDoNotRemind;
    const doSkipDeprecation = (exception: string[], deprecatedFlowExceptions: string[]) => {
      return (
        exception.includes(currencyName) ||
        !deprecatedFlowExceptions.includes(currentFlow) ||
        currentFlow === FlowName.unknown
      );
    };
    const alreadyDismissed = skippedDeprecations.includes(currencyName);
    const skipWarningScreen =
      doSkipDeprecation(
        warningScreenRules?.exception || [],
        warningScreenRules?.deprecatedFlow || [],
      ) ||
      alreadyDismissed ||
      hasDisplayDeprecateWarning;
    const skipClearSigningScreen =
      doSkipDeprecation(
        clearSigningScreenRules?.exception || [],
        clearSigningScreenRules?.deprecatedFlow || [],
      ) || alreadyDismissed;
    const skipErrorScreen = doSkipDeprecation(
      errorScreenRules?.exception || [],
      errorScreenRules?.deprecatedFlow || [],
    );

    const handleContinue = () => {
      setHasDisplayDeprecateWarning(true);
      deviceDeprecationRules.onContinue(false);
    };
    if (deviceDeprecationRules.errorScreenVisible) {
      deviceDeprecationRules.onContinue(!skipErrorScreen);
    } else if (deviceDeprecationRules.warningScreenVisible && !skipWarningScreen) {
      return (
        <DeviceDeprecationScreen
          onContinue={handleContinue}
          productName={getDeviceModel(modelId).productName}
          screenName={DeviceDeprecationScreens.warningScreen}
          displayClearSigningWarning={
            deviceDeprecationRules.clearSigningScreenVisible && !skipClearSigningScreen
          }
          coinName={currencyName}
          date={date}
        />
      );
    } else if (deviceDeprecationRules.clearSigningScreenVisible && !skipClearSigningScreen) {
      return (
        <DeviceDeprecationScreen
          coinName={currencyName}
          date={date}
          onContinue={handleContinue}
          productName={getDeviceModel(modelId).productName}
          screenName={DeviceDeprecationScreens.clearSigningScreen}
        />
      );
    }
    deviceDeprecationRules.onContinue(false);
  }

  // Temporary hardcoded rule for Nano S and Aptos / Hedera
  // to remove once dmk is supported on Android with cable
  if (llmNanoSDeprecation?.enabled) {
    const flowName = getFlowName(location, request);
    const isToDeprecate = [FlowName.send, FlowName.receive, FlowName.staking].includes(flowName);
    if (llmNanoSDeprecation.params?.currencies?.includes(currencyName)) {
      if (device?.modelId === DeviceModelId.nanoS && isToDeprecate) {
        return (
          <DeviceDeprecationScreen
            productName={getDeviceModel(device.modelId).productName}
            screenName={DeviceDeprecationScreens.errorScreen}
            coinName={currencyName}
          />
        );
      }
    }
  }

  if (displayUpgradeWarning && appAndVersion) {
    return renderWarningOutdated({
      t,
      appName: appAndVersion.name,
      passWarning: passWarning!,
      navigation,
      colors,
      theme,
    });
  }

  if (repairModalOpened && repairModalOpened.auto) {
    return (
      <AutoRepair
        t={t}
        onDone={closeRepairModal!}
        device={device!}
        navigation={navigation}
        colors={colors}
        theme={theme}
      />
    );
  }

  if (requestQuitApp) {
    return renderRequestQuitApp({
      t,
      device: selectedDevice,
      colors,
      theme,
    });
  }

  if (installingLanguage) {
    return (
      <Flex>
        <Flex my={7}>
          <DeviceActionProgress progress={progress} />
        </Flex>
        <Flex mb={5}>
          <Text variant="h4">{t("deviceLocalization.installingLanguage")}</Text>
        </Flex>
        <ModalLock />
      </Flex>
    );
  }

  if (installingApp) {
    const appName = requestOpenApp;
    const props = {
      t,
      description: t("DeviceAction.installApp", {
        percentage: (progress! * 100).toFixed(0) + "%",
        appName,
      }),
      colors,
      theme,
      appName,
      analyticsPropertyFlow,
      request: request as AppRequest,
    };
    return <LoadingAppInstall {...props} />;
  }

  if (requiresAppInstallation) {
    const { appName, appNames: maybeAppNames } = requiresAppInstallation;
    const appNames = maybeAppNames?.length ? maybeAppNames : [appName];
    return renderRequiresAppInstallation({
      t,
      navigation,
      appNames,
      onOpenManager,
      colors,
      theme,
    });
  }

  if (allowManagerRequested) {
    return renderAllowManager({
      t,
      device: selectedDevice,
      colors,
      theme,
      showStuckHint,
    });
  }

  if (allowRenamingRequested) {
    return renderAllowManager({
      t,
      device: selectedDevice,
      colors,
      theme,
      requestType: "rename",
    });
  }

  if (languageInstallationRequested) {
    return renderAllowLanguageInstallation({
      t,
      theme,
      device: selectedDevice,
    });
  }

  // FIXME when we rework the error rendering, this should be handled at that
  // level instead of being an exception here.
  if (imageRemoveRequested) {
    if (error) {
      const refused = error?.name === "UserRefusedOnDevice";
      const noImage = error?.name === "ImageDoesNotExistOnDevice";
      if (refused || noImage) {
        return renderError({
          t,
          navigation,
          error,
          onRetry: refused ? onRetry : undefined,
          colors,
          theme,
          hasExportLogButton: false,
          Icon: Icons.InformationFill,
          iconColor: colorsFromStyled.primary.c80,
          device: device ?? undefined,
        });
      }
    } else {
      return renderAllowRemoveCustomLockscreen({
        t,
        theme,
        device: selectedDevice,
      });
    }
  }

  if (listingApps) {
    return renderLoading({
      t,
      description: t("DeviceAction.listApps"),
      colors,
      theme,
      showStuckHint,
    });
  }

  // Check for NanoS + ThorSwap incompatibility
  const provider = (request as { provider?: string })?.provider;
  const isThorSwap = provider?.toLowerCase() === "thorswap";
  const isNanoS = device?.modelId === DeviceModelId.nanoS;

  if (completeExchangeStarted && completeExchangeError && isNanoS && isThorSwap) {
    const exchange = (request as { exchange?: ExchangeSwap })?.exchange;
    return (
      <ThorSwapIncompatibility
        t={t}
        device={selectedDevice}
        provider={provider}
        theme={theme}
        onClose={onClose}
        sourceCurrency={exchange?.fromCurrency.id}
        targetCurrency={exchange?.toCurrency.id}
      />
    );
  }

  if (completeExchangeStarted && !completeExchangeResult && !completeExchangeError) {
    if (renderExchangeConfirmation) return renderExchangeConfirmation();

    const swapRequest = {
      ...request,
      colors,
      selectedDevice,
      theme,
      walletState,
      settingsState,
      estimatedFees: status.estimatedFees,
    } as {
      selectedDevice: Device;
      provider: TermsProviders;
      transaction: Transaction;
      exchangeRate: ExchangeRate;
      exchange: ExchangeSwap;
      colors: Theme["colors"];
      theme: "dark" | "light";
      amountExpectedTo?: string;
      estimatedFees?: string;
      walletState: WalletState;
      settingsState: SettingsState;
    };

    return renderExchange({
      swapRequest,
      exchangeType: (request as { exchangeType: number })?.exchangeType,
      t,
      device: device!,
      theme,
    });
  }

  if (allowOpeningRequestedWording || requestOpenApp) {
    // requestOpenApp for Nano S 1.3.1 (need to ask user to open the app.)
    const wording = allowOpeningRequestedWording || requestOpenApp;
    return renderAllowOpeningApp({
      t,
      navigation,
      device: selectedDevice,
      wording: wording!,
      tokenContext: (request as { tokenCurrency?: TokenCurrency })?.tokenCurrency,
      isDeviceBlocker: !requestOpenApp,
      colors,
      theme,
    });
  }

  if (inWrongDeviceForAccount) {
    return renderInWrongAppForAccount({
      t,
      onRetry,
      colors,
      theme,
    });
  }

  if (!isLoading && error) {
    /** @TODO Put that back if the app is still crashing */
    // track("DeviceActionError", error);

    // NB Until we find a better way, remap the error if it's 6d06 (LNS, LNSP, LNX) or 6d07 (Stax) and we haven't fallen
    // into another handled case.
    if (
      device &&
      (error?.name === "DeviceNotOnboarded" ||
        (error?.name === "TransportStatusError" &&
          ((error as Error).message.includes("0x6d06") ||
            (error as Error).message.includes("0x6d07"))))
    ) {
      return renderDeviceNotOnboarded({ t, device, navigation });
    }

    if (error?.name === "LatestFirmwareVersionRequired") {
      return <RequiredFirmwareUpdate navigation={navigation} device={selectedDevice} />;
    }

    if (error?.name === "UnsupportedFeatureError") {
      return <UnsupportedFeatureComponent error={error} />;
    }

    if (error?.name === "NoSuchAppOnProvider" && device?.modelId === DeviceModelId.nanoS) {
      // This should be only happening for Nano S devices, but in order to make sure we don't miss any
      // use case for other devices we keep the check and will consider to remove it later after complete
      // checks.
      return <NanoSNotSupportedComponent />;
    }

    if (error?.name === "UserRefusedDeviceNameChange") {
      return renderError({
        t,
        navigation,
        error,
        colors,
        theme,
        iconColor: "warning.c60",
        Icon: Icons.WarningFill,
        device: device ?? undefined,
      });
    }

    return renderError({
      t,
      navigation,
      error,
      managerAppName:
        (error as Status["error"])?.name === "UpdateYourApp"
          ? (error as Status["error"])?.managerAppName
          : undefined,
      onRetry,
      colors,
      theme,
      device: device ?? undefined,
      currencyName: currencyName,
    });
  }

  if ((!isLoading && !device) || unresponsive || isLocked) {
    return (
      <ConnectYourDevice
        device={selectedDevice}
        unresponsive={unresponsive}
        isLocked={isLocked === null ? undefined : isLocked}
        onSelectDeviceLink={onSelectDeviceLink}
      />
    );
  }

  if (isLoading || (allowOpeningGranted && !appAndVersion)) {
    return renderLoading({
      t,
      colors,
      theme,
      showStuckHint,
    });
  }

  if (deviceInfo && deviceInfo.isBootloader) {
    if (isLdmkOsUpdatesEnabled && device) {
      return <BootloaderDiscovered device={device} />;
    }
    return renderBootloaderStep({ onAutoRepair: onAutoRepair!, t });
  }

  if (request && device && deviceSignatureRequested) {
    const { account, parentAccount, status, transaction } =
      request as unknown as React.ComponentProps<typeof ValidateOnDevice>;

    if (account && status && transaction) {
      navigation.setOptions({
        headerLeft: undefined,
        headerRight: undefined,
        gestureEnabled: false,
      });
      return (
        <>
          <PreventNativeBack />
          <SkipLock />
          <ValidateOnDevice
            device={device}
            account={account}
            parentAccount={parentAccount}
            transaction={transaction}
            status={status}
          />
        </>
      );
    } else if (account && typeof transaction === "string") {
      // sign raw transaction case
      return (
        <>
          <PreventNativeBack />
          <SkipLock />
          <ValidateRawOnDevice
            device={device}
            account={account}
            parentAccount={parentAccount}
            transaction={transaction}
          />
        </>
      );
    }
  }

  if (request && device && signMessageRequested) {
    const { account } = request as unknown as { account: AccountLike };
    return (
      <>
        <PreventNativeBack />
        <SkipLock />
        <ValidateMessageOnDevice device={device} account={account} message={signMessageRequested} />
      </>
    );
  }

  if (typeof deviceStreamingProgress === "number") {
    return renderLoading({
      t,
      description:
        deviceStreamingProgress > 0
          ? t("send.verification.streaming.accurate", {
              percentage: (deviceStreamingProgress * 100).toFixed(0) + "%",
            })
          : t("send.verification.streaming.inaccurate"),
      colors,
      theme,
      lockModal: true,
    });
  }

  if (!payload) {
    return null;
  }

  if (onResult) {
    return <RenderOnResultCallback onResult={onResult} payload={payload} />;
  }

  if (renderOnResult) {
    return renderOnResult(payload);
  }

  return null;
} // work around for not updating state inside scope of main function with a callback

const RenderOnResultCallback = <P,>({
  onResult,
  payload,
}: {
  onResult: ((_: NonNullable<P>) => void | Promise<void>) | undefined;
  payload: NonNullable<P>;
}) => {
  // onDidMount
  useEffect(() => {
    onResult && onResult(payload);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
};
