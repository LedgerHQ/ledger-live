import type { State } from "~/renderer/reducers";
import React, { Component, useEffect, useState } from "react";
import BigNumber from "bignumber.js";
import { Trans, useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { Action } from "@ledgerhq/live-common/hw/actions/types";
import type { Theme } from "@ledgerhq/react-ui";
import { EConnResetError, UnresponsiveDeviceError } from "@ledgerhq/live-common/errors";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import {
  addNewDeviceModel,
  setLastSeenDeviceInfo,
  setPreferredDeviceModel,
} from "~/renderer/actions/settings";
import {
  preferredDeviceModelSelector,
  settingsStoreSelector as settingsSelector,
  trackingEnabledSelector,
} from "~/renderer/reducers/settings";
import { DeviceModelId, getDeviceModel } from "@ledgerhq/devices";
import AutoRepair from "~/renderer/components/AutoRepair";
import { BootloaderRecoveryEntry } from "LLD/features/OsUpdate/components/BootloaderRecoveryEntry";
import { useFeature } from "@features/platform-feature-flags";
import TransactionConfirm from "~/renderer/components/TransactionConfirm";
import TransactionRawConfirm from "~/renderer/components/TransactionRawConfirm";
import SignMessageConfirm from "~/renderer/components/SignMessageConfirm";
import useTheme from "~/renderer/hooks/useTheme";
import {
  DeviceNotOnboardedErrorComponent,
  InstallingApp,
  renderAllowLanguageInstallation,
  renderAllowManager,
  renderAllowOpeningApp,
  renderAllowRemoveCustomLockscreen,
  renderBootloaderStep,
  ConnectYourDevice,
  renderError,
  renderInstallingLanguage,
  renderInWrongAppForAccount,
  renderListingApps,
  renderLoading,
  renderLockedDeviceError,
  renderRequestQuitApp,
  renderRequiresAppInstallation,
  renderSecureTransferDeviceConfirmation,
  renderSwapDeviceConfirmation,
  renderWarningOutdated,
} from "./rendering";
import { useGetSwapTrackingProperties } from "~/renderer/screens/exchange/Swap2/utils";
import {
  Account,
  AccountLike,
  AnyMessage,
  DeviceInfo,
  DeviceModelInfo,
} from "@ledgerhq/types-live";
import { ExchangeRate, ExchangeSwap } from "@ledgerhq/live-common/exchange/swap/types";
import { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import { AppAndVersion, DeviceDeprecationRules } from "@ledgerhq/live-common/hw/connectApp";
import { Device } from "@ledgerhq/types-devices";
import { TokenCurrency } from "@domain/entity-currency-token";
import {
  FlowName,
  getCurrencyName,
  getFlowName,
  getNoSuchAppProviderLearnMoreMetadataPerApp,
  isDeviceNotOnboardedError,
} from "./utils";
import { useKeepScreenAwake } from "~/renderer/hooks/useKeepScreenAwake";
import { walletSelector } from "~/renderer/reducers/wallet";
import { useTrackManagerSectionEvents } from "~/renderer/analytics/hooks/useTrackManagerSectionEvents";
import { useTrackReceiveFlow } from "~/renderer/analytics/hooks/useTrackReceiveFlow";
import { useTrackAddAccountModal } from "~/renderer/analytics/hooks/useTrackAddAccountModal";
import { useTrackExchangeFlow } from "~/renderer/analytics/hooks/useTrackExchangeFlow";
import { useTrackSendFlow } from "~/renderer/analytics/hooks/useTrackSendFlow";
import { HOOKS_TRACKING_LOCATIONS } from "~/renderer/analytics/hooks/variables";
import { useTrackSyncFlow } from "~/renderer/analytics/hooks/useTrackSyncFlow";
import { useTrackGenericDAppTransactionSend } from "~/renderer/analytics/hooks/useTrackGenericDAppTransactionSend";
import { useTrackTransactionChecksFlow } from "~/renderer/analytics/hooks/useTrackTransactionChecksFlow";
import { useTrackDmkErrorsEvents } from "~/renderer/analytics/hooks/useTrackDmkErrorsEvents";
import { identitiesSlice, DeviceId } from "@domain/entity-client-identity";
import type { ReadOnlyModeExitSource } from "@features/platform-device-onboarding-analytics";
import { useBuyDeviceIntercept } from "~/renderer/hooks/useBuyDeviceIntercept";
import {
  DeviceDeprecationScreen,
  DeviceDeprecationScreens,
} from "./Screen/DeviceDeprecationScreen";

export type LedgerError = Error;

type PartialNullable<T> = {
  [P in keyof T]?: T[P] | null;
};

export type States = PartialNullable<{
  appAndVersion: AppAndVersion;
  device: Device;
  unresponsive: boolean;
  isLocked: boolean;
  error: LedgerError & {
    name?: string;
    managerAppName?: string;
  };
  isLoading: boolean;
  allowManagerRequested: boolean;
  allowRenamingRequested: boolean;
  requestQuitApp: boolean;
  deviceInfo: DeviceInfo;
  deviceId: DeviceId | null | undefined;
  latestFirmware: unknown;
  onRepairModal: (open: boolean) => void;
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
  signMessageRequested: AnyMessage;
  allowOpeningGranted: boolean;
  completeExchangeStarted: boolean;
  completeExchangeResult: Transaction;
  completeExchangeError: Error;
  imageRemoveRequested: boolean;
  imageRemoved: boolean;
  installingApp: boolean;
  progress: number;
  listingApps: boolean;
  amountExpectedTo: string;
  estimatedFees: string;
  imageLoadRequested: boolean;
  loadingImage: boolean;
  imageLoaded: boolean;
  imageCommitRequested: boolean;
  manifestName: string;
  manifestId: string;
  transactionChecksOptInTriggered: boolean;
  transactionChecksOptIn: boolean;
  deviceDeprecationRules?: DeviceDeprecationRules;
}>;

type InnerProps<P> = {
  Result?: React.ComponentType<P>;
  onResult?: (_: NonNullable<P>) => void;
  onError?: (_: Error) => Promise<void> | void;
  onOpenManager?: () => void;
  onRepairCancelled?: () => void;
  renderOnResult?: (_: P) => React.JSX.Element | null;
  renderDeviceSignatureRequested?: (args: { device: Device; request: unknown }) => React.ReactNode;
  renderLockedDevice?: (args: {
    device?: Device | null;
    modelId: DeviceModelId;
    theme: Theme["theme"];
    onRetry?: (() => void) | null | undefined;
    inlineRetry?: boolean;
  }) => React.ReactNode;
  onSelectDeviceLink?: () => void;
  analyticsPropertyFlow?: string;
  overridesPreferredDeviceModel?: DeviceModelId;
  inlineRetry?: boolean; // Set to false if the retry mechanism is handled externally.
  location?: HOOKS_TRACKING_LOCATIONS;
  // Replaces the on-device exchange confirmation with a caller-owned screen, for
  // flows that reuse the exchange behind their own design.
  renderExchangeConfirmation?: () => React.ReactNode;
  readOnlyModeExitSource?: ReadOnlyModeExitSource;
};

type Props<H extends States, P> = InnerProps<P> & {
  status: H;
  payload?: P | null;
};

class OnResult<P> extends Component<{ payload: P; onResult: (_: P) => void }> {
  componentDidMount() {
    const { onResult, payload } = this.props;
    onResult?.(payload);
  }

  render() {
    return null;
  }
}

export const DeviceActionDefaultRendering = <R, H extends States, P>({
  status: hookState,
  payload,
  request,
  Result,
  onResult,
  onError,
  onOpenManager,
  onRepairCancelled,
  renderDeviceSignatureRequested,
  renderLockedDevice,
  overridesPreferredDeviceModel,
  inlineRetry = true,
  analyticsPropertyFlow,
  location,
  renderExchangeConfirmation,
  readOnlyModeExitSource = "device_connection",
}: Props<H, P> & {
  request?: R;
}) => {
  const {
    appAndVersion,
    device,
    unresponsive,
    isLocked,
    error,
    isLoading,
    allowManagerRequested,
    allowRenamingRequested,
    imageRemoveRequested,
    requestQuitApp,
    deviceInfo,
    deviceId,
    latestFirmware,
    repairModalOpened,
    requestOpenApp,
    allowOpeningRequestedWording,
    installingApp,
    progress,
    listingApps,
    requiresAppInstallation,
    languageInstallationRequested,
    installingLanguage,
    inWrongDeviceForAccount,
    onRetry,
    onAutoRepair,
    closeRepairModal,
    onRepairModal,
    deviceSignatureRequested,
    deviceStreamingProgress,
    transactionChecksOptInTriggered,
    transactionChecksOptIn,
    displayUpgradeWarning,
    passWarning,
    completeExchangeStarted,
    completeExchangeResult,
    completeExchangeError,
    allowOpeningGranted,
    signMessageRequested,
    manifestId,
    manifestName,
    deviceDeprecationRules,
  } = hookState;

  const dispatch = useDispatch();
  const isOsUpdateRecoveryEnabled = useFeature("ldmkOsUpdates")?.enabled ?? false;
  const preferredDeviceModel = useSelector(preferredDeviceModelSelector);
  const swapDefaultTrack = useGetSwapTrackingProperties();
  const stateSettings = useSelector(settingsSelector);
  const assetManagementSettings = useSelector((state: State) => state.settingsAssetManagement);
  const walletState = useSelector(walletSelector);
  const isTrackingEnabled = useSelector(trackingEnabledSelector);
  const [hasDisplayDeprecateWarning, setHasDisplayDeprecateWarning] = useState(false);

  useTrackManagerSectionEvents({
    location: location === HOOKS_TRACKING_LOCATIONS.managerDashboard ? location : undefined,
    device,
    allowManagerRequested: hookState.allowManagerRequested,
    clsImageRemoved: hookState.imageRemoved,
    error,
    isTrackingEnabled,
  });

  useTrackReceiveFlow({
    location: location === HOOKS_TRACKING_LOCATIONS.receiveModal ? location : undefined,
    device,
    error,
    inWrongDeviceForAccount,
    isLocked,
    isTrackingEnabled,
  });

  useTrackAddAccountModal({
    location: location === HOOKS_TRACKING_LOCATIONS.addAccountModal ? location : undefined,
    device,
    error,
    isTrackingEnabled,
    requestOpenApp,
    userMustConnectDevice: !isLoading && !device,
    isLocked,
  });

  useTrackExchangeFlow({
    location: location === HOOKS_TRACKING_LOCATIONS.exchange ? location : undefined,
    device,
    error,
    isTrackingEnabled,
    isLocked,
    inWrongDeviceForAccount,
    isRequestOpenAppExchange: requestOpenApp === "Exchange",
  });

  useTrackSyncFlow({
    location: location === HOOKS_TRACKING_LOCATIONS.ledgerSync ? location : undefined,
    device,
    error,
    allowManagerRequested: hookState.allowManagerRequested,
    requestOpenApp,
    isLedgerSyncAppOpen: appAndVersion?.name === "Ledger Sync",
    isLocked,
    isTrackingEnabled,
    inWrongDeviceForAccount,
  });

  useTrackSendFlow({
    location: location === HOOKS_TRACKING_LOCATIONS.sendModal ? location : undefined,
    device,
    error,
    inWrongDeviceForAccount,
    isLocked,
    isTrackingEnabled,
  });

  useTrackGenericDAppTransactionSend({
    location:
      location === HOOKS_TRACKING_LOCATIONS.genericDAppTransactionSend ? location : undefined,
    device,
    error,
    allowManagerRequested: hookState.allowManagerRequested,
    requestOpenApp,
    openedAppName: appAndVersion?.name,
    isLocked,
    inWrongDeviceForAccount,
    isTrackingEnabled,
  });

  useTrackTransactionChecksFlow({
    location,
    device,
    deviceInfo,
    appAndVersion,
    transactionChecksOptInTriggered,
    transactionChecksOptIn,
    isTrackingEnabled,
  });

  useTrackDmkErrorsEvents({ error });

  const type = useTheme().theme;

  const modelId = device ? device.modelId : overridesPreferredDeviceModel || preferredDeviceModel;

  useEffect(() => {
    if (modelId !== preferredDeviceModel) {
      dispatch(setPreferredDeviceModel(modelId));
    }
  }, [dispatch, modelId, preferredDeviceModel]);

  const { t } = useTranslation();

  useEffect(() => {
    if (error && onError) {
      onError(error);
    }
  }, [error, onError]);

  useEffect(() => {
    if (deviceInfo && device) {
      const lastSeenDevice: DeviceModelInfo = {
        modelId: device.modelId,
        deviceInfo,
        apps: [],
      };
      dispatch(
        setLastSeenDeviceInfo({
          lastSeenDevice,
          latestFirmware,
          source: readOnlyModeExitSource,
        }),
      );
      dispatch(addNewDeviceModel({ deviceModelId: lastSeenDevice.modelId }));
    }
  }, [dispatch, device, deviceInfo, latestFirmware, readOnlyModeExitSource]);

  // Add deviceId to identities store when detected
  useEffect(() => {
    if (deviceId) {
      dispatch(identitiesSlice.actions.addDeviceId(deviceId));
    }
  }, [dispatch, deviceId]);

  const currencyName: string = getCurrencyName(request);
  if (deviceDeprecationRules && request) {
    const { clearSigningScreenRules, warningScreenRules, errorScreenRules, date, modelId } =
      deviceDeprecationRules;

    const currentFlow = getFlowName(location, request);
    const skippedDeprecations = stateSettings.deprecationDoNotRemind;
    const doSkipDeprecation = (exception: string[], deprecatedFlow: string[]) => {
      return (
        exception.includes(currencyName) ||
        !deprecatedFlow.includes(currentFlow) ||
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
      ) || hasDisplayDeprecateWarning;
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
          coinName={currencyName}
          date={date}
          onContinue={handleContinue}
          productName={getDeviceModel(modelId).productName}
          displayClearSigningWarning={
            deviceDeprecationRules.clearSigningScreenVisible && !skipClearSigningScreen
          }
          screenName={DeviceDeprecationScreens.warningScreen}
        />
      );
    } else if (deviceDeprecationRules.clearSigningScreenVisible && !skipClearSigningScreen) {
      return (
        <DeviceDeprecationScreen
          onContinue={handleContinue}
          productName={getDeviceModel(modelId).productName}
          screenName={DeviceDeprecationScreens.clearSigningScreen}
          coinName={currencyName}
          date={date}
        />
      );
    }
    deviceDeprecationRules.onContinue(false);
  }

  if (displayUpgradeWarning && appAndVersion && passWarning) {
    return renderWarningOutdated({ appName: appAndVersion.name, passWarning, onOpenManager });
  }

  if (repairModalOpened && repairModalOpened.auto && closeRepairModal) {
    return <AutoRepair onDone={closeRepairModal} onCancel={onRepairCancelled} />;
  }

  if (requestQuitApp) {
    return renderRequestQuitApp({ modelId, type });
  }

  if (installingApp && requestOpenApp && request) {
    const appName = requestOpenApp;
    return (
      <InstallingApp
        type={type}
        modelId={modelId}
        appName={appName}
        progress={progress ?? 0}
        request={request}
        analyticsPropertyFlow={analyticsPropertyFlow}
      />
    );
  }

  if (installingLanguage) {
    return renderInstallingLanguage({ progress: progress ?? 0, t });
  }

  if (requiresAppInstallation) {
    const { appName, appNames: maybeAppNames } = requiresAppInstallation;
    const appNames = maybeAppNames?.length ? maybeAppNames : [appName];

    return renderRequiresAppInstallation({ appNames, onOpenManager });
  }

  if (allowRenamingRequested) {
    return renderAllowManager({ modelId, type, requestType: "rename" });
  }

  if (allowManagerRequested) {
    return renderAllowManager({ modelId, type });
  }

  if (languageInstallationRequested) {
    return renderAllowLanguageInstallation({ modelId, type, t });
  }
  if (imageRemoveRequested) {
    const refused = error?.name === "UserRefusedOnDevice";
    const noImage = error?.name === "ImageDoesNotExistOnDevice";
    if (error) {
      if (refused || noImage) {
        return renderError({
          t,
          inlineRetry,
          error,
          onRetry: refused ? onRetry : undefined,
          info: true,
        });
      }
    } else {
      return renderAllowRemoveCustomLockscreen({ modelId, type });
    }
  }

  if (listingApps) {
    return renderListingApps();
  }

  if (completeExchangeStarted && !completeExchangeResult && !completeExchangeError && !isLoading) {
    if (renderExchangeConfirmation) {
      return renderExchangeConfirmation();
    }

    const { exchangeType } = request as { exchangeType: number };

    // FIXME: could use a TS enum (when LLD will be in TS) or a JS object instead of raw numbers for switch values for clarity
    switch (exchangeType) {
      // swap
      case 0x00: {
        const {
          transaction,
          exchange,
          provider,
          rate = 1,
          amountExpectedTo = 0,
        } = request as {
          transaction: Transaction;
          exchange: ExchangeSwap;
          provider: string;
          rate: number;
          amountExpectedTo: number;
        };
        const { estimatedFees } = hookState;

        return renderSwapDeviceConfirmation({
          modelId: device.modelId,
          type,
          transaction,
          exchangeRate: {
            provider,
            rate: new BigNumber(rate),
          } as ExchangeRate,
          exchange,
          swapDefaultTrack,
          amountExpectedTo: amountExpectedTo.toString() ?? undefined,
          estimatedFees: estimatedFees?.toString() ?? undefined,
          stateSettings: assetManagementSettings,
          walletState,
        });
      }

      case 0x01: // sell
      case 0x02: // fund
        return renderSecureTransferDeviceConfirmation({
          exchangeType: exchangeType === 0x01 ? "sell" : "fund",
          modelId,
          type,
        });

      default:
        return <div>{"Confirm exchange on your device"}</div>;
    }
  }

  if (allowOpeningRequestedWording || requestOpenApp) {
    // requestOpenApp for Nano S 1.3.1 (need to ask user to open the app.)
    const wording = allowOpeningRequestedWording || requestOpenApp || "";
    const { tokenCurrency } = request as { tokenCurrency: TokenCurrency };
    const tokenContext = tokenCurrency;
    return renderAllowOpeningApp({
      modelId,
      type,
      wording,
      tokenContext,
      isDeviceBlocker: !requestOpenApp,
    });
  }

  if (inWrongDeviceForAccount) {
    return renderInWrongAppForAccount({ t, onRetry });
  }

  if (unresponsive || error?.name === "TransportRaceCondition") {
    return renderError({
      t,
      error: new UnresponsiveDeviceError(),
      onRetry,
      withExportLogs: false,
    });
  }

  if (!isLoading && error) {
    const e = error as { name?: string };
    if (
      e.name === "ManagerNotEnoughSpace" ||
      e.name === "OutdatedApp" ||
      e.name === "UpdateYourApp"
    ) {
      return renderError({
        t,
        error,
        onOpenManager,
        managerAppName:
          e.name === "UpdateYourApp"
            ? (error as { managerAppName?: string }).managerAppName
            : undefined,
      });
    }

    if (e.name === "LatestFirmwareVersionRequired") {
      return renderError({
        t,
        error,
        requireFirmwareUpdate: true,
        onOpenManager,
      });
    }

    // NB Until we find a better way, remap the error if it's 6d06 (LNS, LNSP, LNX) or 6d07 (Stax) and we haven't fallen
    // into another handled case.
    if (isDeviceNotOnboardedError(e)) {
      return <DeviceNotOnboardedErrorComponent t={t} device={device} location={location} />;
    }

    if (e.name === "NoSuchAppOnProvider") {
      return renderError({
        t,
        error,
        withOpenManager: true,
        withExportLogs: true,
        ...(device && { device }),
        ...getNoSuchAppProviderLearnMoreMetadataPerApp((request as { appName: string })?.appName),
      });
    }

    // workaround to catch ECONNRESET error and show better message
    if ((error as Error)?.message?.includes("ECONNRESET")) {
      return renderError({
        t,
        error: new EConnResetError(),
        onRetry,
        withExportLogs: true,
      });
    }

    let withExportLogs = true;
    let warning = false;
    let withDescription = true;
    // User rejections, should be rendered as warnings and not export logs.
    // All the error rendering needs to be unified, the same way we do for ErrorIcon
    // not handled here.
    if (
      error?.name === "UserRefusedFirmwareUpdate" ||
      error?.name === "UserRefusedAllowManager" ||
      error?.name === "UserRefusedOnDevice" ||
      error?.name === "UserRefusedAddress" ||
      error?.name === "UserRefusedDeviceNameChange" ||
      error?.name === "LanguageInstallRefusedOnDevice"
    ) {
      withExportLogs = false;
      warning = true;
    }

    if (error?.name === "UserRefusedDeviceNameChange") {
      withDescription = false;
    }
    return renderError({
      t,
      error,
      warning,
      onRetry,
      withExportLogs,
      device: device ?? undefined,
      inlineRetry,
      withDescription,
      currencyName: currencyName,
    });
  }

  // Renders an error as long as LLD is using the "event" implementation of device actions
  if (isLocked) {
    if (renderLockedDevice) {
      return renderLockedDevice({ device, modelId, theme: type, onRetry, inlineRetry });
    }
    return renderLockedDeviceError({ t, device, onRetry, inlineRetry });
  }

  if (!isLoading && !device) {
    return (
      <ConnectYourDevice
        modelId={modelId}
        type={type}
        unresponsive={unresponsive}
        device={device}
        onRepairModal={onRepairModal}
      />
    );
  }

  if (isLoading || (allowOpeningGranted && !appAndVersion)) {
    return renderLoading();
  }

  if (deviceInfo?.isBootloader && onAutoRepair) {
    if (isOsUpdateRecoveryEnabled && device) {
      return <BootloaderRecoveryEntry device={device} />;
    }
    return renderBootloaderStep({ onAutoRepair });
  }

  if (request && device && deviceSignatureRequested) {
    if (renderDeviceSignatureRequested) {
      return renderDeviceSignatureRequested({ device, request });
    }
    const { account, parentAccount, status, transaction } = request as unknown as {
      account: AccountLike;
      parentAccount: Account | null;
      status: TransactionStatus;
      transaction: Transaction;
    };
    if (account && status && transaction) {
      return (
        <TransactionConfirm
          device={device}
          account={account}
          parentAccount={parentAccount}
          transaction={transaction}
          status={status}
          manifestId={manifestId}
          manifestName={manifestName}
        />
      );
    } else if (account && typeof transaction === "string") {
      // sign raw transaction case
      return (
        <TransactionRawConfirm
          device={device}
          account={account}
          parentAccount={parentAccount}
          transaction={transaction}
          manifestId={manifestId}
          manifestName={manifestName}
        />
      );
    }
  }

  if (request && signMessageRequested) {
    const { account, parentAccount } = request as unknown as {
      account: AccountLike;
      parentAccount: Account | null;
    };
    return (
      <SignMessageConfirm
        device={device}
        account={account}
        parentAccount={parentAccount}
        signMessageRequested={signMessageRequested}
      />
    );
  }

  if (typeof deviceStreamingProgress === "number") {
    return renderLoading({
      children:
        deviceStreamingProgress > 0 ? (
          // with streaming event, we have accurate version of the wording
          <Trans
            i18nKey="send.steps.verification.streaming.accurate"
            values={{ percentage: (deviceStreamingProgress * 100).toFixed(0) + "%" }}
          />
        ) : (
          // otherwise, we're not accurate (usually because we don't need to, it's fast case)

          <Trans i18nKey="send.steps.verification.streaming.inaccurate" />
        ),
    });
  }

  if (!payload) {
    return null;
  }

  return (
    <>
      {Result ? <Result {...payload} /> : null}
      {onResult ? <OnResult onResult={onResult} payload={payload} /> : null}
    </>
  );
};

/**
 * Inner DeviceAction: performs the device action. Used by the default export after intercept.
 */
function DeviceActionInner<R, H extends States, P>({
  action,
  request,
  location,
  ...props
}: InnerProps<P> & {
  action: Action<R, H, P>;
  request: R;
}): React.JSX.Element {
  const device = useSelector(getCurrentDevice);
  const hookState = action.useHook(device, request);
  const payload = action.mapResult(hookState);
  useKeepScreenAwake(true);

  return (
    <DeviceActionDefaultRendering
      status={hookState}
      request={request}
      payload={payload}
      location={location}
      {...props}
    />
  );
}

/**
 * Perform an action involving a device.
 * Intercepts when user has no onboarded device: opens Buy Device modal and returns null.
 * @prop action: one of the actions/*
 * @prop request: an object that is the input of that action
 * @prop Result optional: an action produces a result, this gives a component to render it
 * @prop onResult optional: an action produces a result, this gives a callback to be called with it
 * @prop location optional: an action might need to know the location for analytics
 */
export default function DeviceAction<R, H extends States, P>(
  props: InnerProps<P> & { action: Action<R, H, P>; request: R },
): React.JSX.Element | null {
  const shouldShowContent = useBuyDeviceIntercept(props.location);

  if (!shouldShowContent) {
    return null;
  }
  return <DeviceActionInner {...props} />;
}
