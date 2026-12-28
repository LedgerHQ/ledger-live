import { useCallback, useMemo, useState } from "react";
import { useOpenLink, useUrlLocalizer } from "@shared/linking";
import { useOperationStatus } from "@shared/observability-operations-react";
import type { UseVerifyAddressExecutorViewModelParams } from "../../hooks/useVerifyAddressExecutorViewModel";
import type { AccountExistence } from "@domain/entity-account-existence";
import { canVerifyOnDevice } from "../../logic/canVerifyOnDevice";
import { RECEIVE_ADDRESS_OPERATION } from "../../logic/receiveOperations";
import { splitAddress } from "../../logic/splitAddress";
import type { ReceiveKindRead } from "../../logic/toReceiveScreenState";
import { toReceiveAddressOperationStatus } from "../../logic/toReceiveAddressOperationStatus";
import { RECEIVE_URLS } from "../../urls";
import type { ReceiveAddressProps } from "./ReceiveAddress.types";
import type { ReceiveAddressViewProps } from "./ReceiveAddressView.types";
import type { ReceiveGateType } from "../../types";
import { useAddressSanctionCheck } from "./useAddressSanctionCheck";
import { RECEIVE_PAGES, useReceiveTracking } from "../../tracking";
import { useReceiveAddressActions } from "./useReceiveAddressActions";
import { useReceiveAddressGate } from "./useReceiveAddressGate";
import { useReceiveNetwork } from "../../hooks/useReceiveNetwork";
import { useReceiveAddressHeader } from "./useReceiveAddressHeader";
import { useReceiveAddressHelp } from "./useReceiveAddressHelp";
import { useReceiveAddressMemo } from "./useReceiveAddressMemo";
import { useReceiveAddressNotices } from "./useReceiveAddressNotices";
import { useReceiveAddressPageEvent } from "./useReceiveAddressPageEvent";
import { useReceiveAddressSelection } from "./useReceiveAddressSelection";
import { useReceiveAddressServiceStatus } from "./useReceiveAddressServiceStatus";
import { useReceiveFamilyAccountData } from "./useReceiveFamilyAccountData";
import { useReceiveFamilyConfig } from "./useReceiveFamilyConfig";
import { useReceiveScreenData, type ReceiveScreenData } from "./useReceiveScreenData";

/** The address waits for the existence of a family that reads it, as its notices depend on it. */
function withAccountExistence(
  data: ReceiveScreenData,
  read: ReceiveKindRead<AccountExistence> | undefined,
  retry: () => void,
): ReceiveScreenData {
  if (data.type !== "ready" || !read || read.data) return data;
  if (read.error !== undefined && !read.pending) return { type: "error", error: read.error, retry };
  return { type: "loading" };
}

export type ReceiveAddressViewModel = ReceiveAddressViewProps &
  Readonly<{
    /** The device verification to mount, while one runs. */
    verification: UseVerifyAddressExecutorViewModelParams | undefined;
  }>;

const GATE_OF_STATE: Partial<Record<ReceiveScreenData["type"], ReceiveGateType>> = {
  onboardingRequired: "onboarding",
  activationRequired: "activation",
};

/** What covers the screen, in the view's order: the incident, then the memo, then the help. */
function toVisiblePage({
  hasServiceStatus,
  hasMemoPanel,
  hasHelpPanel,
}: Readonly<{ hasServiceStatus: boolean; hasMemoPanel: boolean; hasHelpPanel: boolean }>) {
  if (hasServiceStatus) return RECEIVE_PAGES.infraWarning;
  if (hasMemoPanel) return RECEIVE_PAGES.needMemo;
  if (hasHelpPanel) return RECEIVE_PAGES.help;
  return RECEIVE_PAGES.confirmation;
}

export function useReceiveAddressViewModel({
  accountUUID,
  assetId,
  onClose,
  onCopyAddress,
  onShareAddress,
  VerifyAddressExecutor,
  getFamilyConfig,
  serviceIncidents,
  onResolveGate,
  checkAddressSanctioned,
  source,
}: ReceiveAddressProps): ReceiveAddressViewModel {
  const { data: screenData, refreshGate: refreshGates } = useReceiveScreenData(
    accountUUID,
    assetId,
  );
  const header = useReceiveAddressHeader(assetId);
  const { accountExistence, accountExistenceRead, receiveNotices, refreshFamilyData } =
    useReceiveFamilyAccountData({
      accountUUID,
      getFamilyConfig,
      asset: header.asset,
      isAssetLoading: header.isAssetLoading,
    });
  const data = useMemo(
    () => withAccountExistence(screenData, accountExistenceRead, refreshFamilyData),
    [screenData, accountExistenceRead, refreshFamilyData],
  );
  const { network } = useReceiveNetwork(assetId);
  const tracking = useReceiveTracking({ asset: assetId, network: network?.id, source });
  const receive = data.type === "ready" ? data.receive : undefined;
  const selection = useReceiveAddressSelection(receive, tracking);
  const refreshGate = useCallback(() => {
    refreshGates();
    refreshFamilyData();
  }, [refreshGates, refreshFamilyData]);
  const familyConfig = useReceiveFamilyConfig({
    getFamilyConfig,
    asset: header.asset,
    receive,
    accountExistence,
    receiveNotices,
  });
  const { copy } = header;
  const { selected: picked } = selection;
  const sanctionStatus = useAddressSanctionCheck(picked?.address, checkAddressSanctioned);
  // A listed address is never shown, copied or verified.
  const selected = sanctionStatus === "clear" ? picked : undefined;
  const { actions, verification, isVerified, verificationExits } = useReceiveAddressActions({
    accountUUID,
    assetId,
    selected,
    familyConfig,
    copy,
    hasVerifyExecutor: !!VerifyAddressExecutor,
    tracking,
    onCopyAddress,
    onShareAddress,
  });

  const openLink = useOpenLink();
  const localizeUrl = useUrlLocalizer();
  const openSupportUrl = useCallback(
    (url: string) => openLink(localizeUrl(url)),
    [openLink, localizeUrl],
  );
  const serviceStatus = useReceiveAddressServiceStatus({
    serviceIncidents,
    continueLabel: copy.continueLabel,
    onOpenUrl: openLink,
    tracking,
  });
  const notices = useReceiveAddressNotices({
    familyConfig,
    selected,
    copy,
    onOpenUrl: openSupportUrl,
    onResolveGate,
    refreshGate,
    tracking,
  });
  const { helpCard, helpPanel } = useReceiveAddressHelp({
    copy,
    onOpenUrl: openSupportUrl,
    tracking,
  });
  const isGateVisible = !serviceStatus && !helpPanel;
  const gate = useReceiveAddressGate({
    gateType: GATE_OF_STATE[data.type],
    isVisible: isGateVisible,
    copy,
    onResolveGate,
    refreshGate,
    tracking,
  });
  const { memoCard, memoPanel } = useReceiveAddressMemo({
    selected,
    copy,
    onOpenUrl: openSupportUrl,
    tracking,
  });
  // The dialog closes from whatever covers the screen: the close is tracked on that page.
  const visiblePage = toVisiblePage({
    hasServiceStatus: !!serviceStatus,
    hasMemoPanel: !!memoPanel,
    hasHelpPanel: !!helpPanel,
  });
  const closeFlow = useCallback(() => {
    tracking.trackButton("close", visiblePage);
    onClose();
  }, [tracking, visiblePage, onClose]);
  // The hint waits for the incident: it would lock a dialog that no longer shows the tiles.
  const shownActions = useMemo(
    () => (serviceStatus && actions.verifyHint ? { ...actions, verifyHint: undefined } : actions),
    [serviceStatus, actions],
  );
  const isAssociationGate =
    data.type === "activationRequired" && familyConfig?.activationMethod === "association";
  const [hadAssociationGate, setHadAssociationGate] = useState(isAssociationGate);
  if (isAssociationGate && !hadAssociationGate) setHadAssociationGate(true);
  // An incident, the help or the memo covers the screen: closing it shows the screen again.
  // The device verification hides the desktop dialog.
  const isScreenVisible = isGateVisible && !memoPanel && !verification;
  useReceiveAddressPageEvent({
    shown: isScreenVisible ? selected?.address : undefined,
    verificationExits,
    isVerified,
    isVerifyPopoverDisplayed: !!shownActions.verifyHint,
    canVerifyOnDevice: canVerifyOnDevice(selected?.verification),
    isTokenAssociationRequired: isAssociationGate || hadAssociationGate,
    tracking,
  });

  const address = useMemo(
    () =>
      selected
        ? {
            value: selected.address,
            parts: splitAddress(selected.address),
            label: selection.options.length > 1 ? copy.addressOptionLabels[selected.id] : undefined,
            assetIcon: header.data?.assetIcon,
          }
        : undefined,
    [selected, header.data, selection.options.length, copy.addressOptionLabels],
  );

  const error =
    data.type === "error"
      ? {
          title: copy.errorTitle,
          description: copy.errorDescription,
          retryLabel: copy.retryLabel,
          onRetry: data.retry,
        }
      : undefined;
  const addressSelection = selection.isSelecting
    ? {
        title: copy.selectAddressTitle,
        options: selection.options.map(({ id }) => ({ id, label: copy.addressOptionLabels[id] })),
        onSelect: selection.select,
      }
    : undefined;

  const sanctioned =
    picked && sanctionStatus === "sanctioned"
      ? {
          title: copy.sanctionedTitle,
          description: copy.sanctionedDescription(picked.address),
          closeLabel: copy.closeLabel,
          onClose: closeFlow,
          learnMore: {
            label: copy.learnMoreLabel,
            onPress: () => openSupportUrl(RECEIVE_URLS.sanctionedAddress),
          },
        }
      : undefined;

  useOperationStatus(
    RECEIVE_ADDRESS_OPERATION,
    toReceiveAddressOperationStatus({
      data,
      isSanctioned: sanctioned !== undefined,
      isAddressShown: address !== undefined,
      isCovered: serviceStatus !== undefined || helpPanel !== undefined,
    }),
    {
      attributes: {
        currency_id: assetId,
        network_id: network?.id,
        source,
        service_incident: serviceIncidents?.length ? true : undefined,
      },
    },
  );

  return {
    isLoading: data.type === "loading" || (!!picked && sanctionStatus === "checking"),
    sanctioned,
    error,
    gate,
    addressSelection,
    address,
    actions: shownActions,
    isVerifying: verification !== undefined,
    notices,
    serviceStatus,
    helpCard,
    helpPanel,
    memoCard,
    memoPanel,
    verification,
    title: header.title,
    networkLabel: header.networkLabel,
    networkIcon: header.data?.networkIcon,
    closeLabel: header.copy.closeLabel,
    backLabel: header.copy.backLabel,
    onBack: selection.backToSelection,
    onClose: closeFlow,
  };
}
