import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { v4 as uuid } from "uuid";
import { addAddress, contactAddress } from "@domain/entity-contact";
import { useMyAvatarUrl } from "@features/platform-avatar";
import {
  useContactsLedgerSyncMutationGuard,
  CONTACTS_EVENT_SOURCE,
  CONTACTS_FLOW,
  CONTACTS_PAGE_EVENTS,
  CONTACTS_PAGE_PROPERTY,
  CONTACTS_TRACK_EVENTS,
  CONTACTS_TRACKING_BUTTON,
  trackContactsAddAddressClick,
  trackContactsLedgerSyncActivate,
  trackContactsLedgerSyncDismiss,
} from "@features/flow-contacts";
import {
  type ContactAddressDetailDialogProps,
  type ContactDetailViewProps,
  useContactDetailSharedState,
  useContactAddressDetailDialog,
  useEmptyContactDetail,
  usePopulatedContactDetail,
} from "@features/flow-contacts-detail";
import {
  isContactsLedgerSyncActivationRequired,
  type ContactsLedgerSyncIntroduction,
} from "@features/flow-contacts-introduction";
import {
  useAddAddressFlowViewModel,
  type AddAddressFlowState,
  type AddAddressInputSource,
} from "@features/flow-contacts-add-address";
import { getMinVersion } from "@ledgerhq/live-common/apps/support";
import { resolveCurrencyConfig } from "@ledgerhq/live-common/flows/send/utils/resolveCurrencyConfig";
import {
  useContactDisplayName,
  resolveEligibleAddressCurrencyIds,
  useContactsFeature,
  useContactsMeContact,
  useOtherContactsAddresses,
} from "@features/platform-contacts";
import {
  useContactsIntentsOrchestrator,
  type ContactsDeviceIntentExecutorProps,
} from "@features/platform-contacts/device";
import { contactsIntentLWMDefinitions } from "../../deviceIntents/contactsIntentPlatformDefinitions";
import {
  resolveContactsCurrencyAnalytics,
  useContactsAnalytics,
  contactsCurrencyAnalyticsDependencies,
} from "../../analytics";
import type { BaseNavigationComposite } from "~/components/RootNavigator/types/helpers";
import { NavigatorName, ScreenName } from "~/const";
import { useDispatch } from "~/context/hooks";
import type { MyWalletNavigatorStackParamList } from "LLM/features/MyWallet/types";
import { useContactsAddressValidationAdapter } from "../../hooks/useContactsAddressValidationAdapter";
import { useContactsLedgerSyncStatus } from "../../hooks/useContactsLedgerSyncStatus";
import { useContactsLedgerSyncActivationDrawer } from "../../hooks/useContactsLedgerSyncActivationDrawer";
import type { ContactsLedgerSyncActivationDrawerProps } from "../../components/ContactsLedgerSyncActivationDrawer";
import type { ContactsAddAddressFlowDrawerProps } from "./components/ContactsAddAddressFlowDrawer/types";
import type { ContactDetailEditDeleteFlowProps } from "./hooks/useContactDetailEditDeleteAdapter";
import { useContactDetailEditDeleteAdapter } from "./hooks/useContactDetailEditDeleteAdapter";
import { useContactAddressDetailActionsAdapter } from "../../hooks/useContactAddressDetailActionsAdapter";

const MANUAL_ADDRESS_VALIDATION_DEBOUNCE_MS = 200;

type ContactDetailScreenViewModel =
  | Readonly<{ status: "redirecting" }>
  | Readonly<{
      status: "closing-delete-sheet";
      editDeleteFlow: ContactDetailEditDeleteFlowProps;
      onDeleteSheetDismissed: () => void;
    }>
  | Readonly<{
      status: "ready";
      addAddressFlowState: AddAddressFlowState;
      addAddressFlowProps: ContactsAddAddressFlowDrawerProps;
      pageProps: ContactDetailViewProps;
      addressDetailDialog: ContactAddressDetailDialogProps;
      isAddressDetailActionSheetOpen: boolean;
      addressDetailActions: ReturnType<typeof useContactAddressDetailActionsAdapter>;
      editDeleteFlow: ContactDetailEditDeleteFlowProps;
      ledgerSyncIntroduction: ContactsLedgerSyncIntroduction;
      ledgerSyncActivationDrawer: ContactsLedgerSyncActivationDrawerProps;
      dieProps: ContactsDeviceIntentExecutorProps | undefined;
      isDeviceSheetRequested: boolean;
      onDeviceSheetDismissed: () => void;
      onDeleteSheetDismissed: () => void;
    }>;

type NavigationProp = BaseNavigationComposite<
  NativeStackNavigationProp<MyWalletNavigatorStackParamList>
>;

export function useContactDetailScreenViewModel(): ContactDetailScreenViewModel {
  const dispatch = useDispatch();
  const isCompletingAddressConfirmation = useRef(false);
  const trackedContactDetailId = useRef<string | undefined>(undefined);
  const trackedAddressDetailId = useRef<string | undefined>(undefined);
  const analytics = useContactsAnalytics();
  const meContact = useContactsMeContact();
  const meAvatarUrl = useMyAvatarUrl();
  const navigation = useNavigation<NavigationProp>();
  const route =
    useRoute<RouteProp<MyWalletNavigatorStackParamList, typeof ScreenName.MyWalletContactDetail>>();
  const { isEnabled, eligibleAddressFamilies, excludedCurrencyIds } = useContactsFeature("mobile");
  const ledgerSyncStatus = useContactsLedgerSyncStatus();
  const { requestMutation, dismissPendingIntent } = useContactsLedgerSyncMutationGuard();
  const { ledgerSyncActivationDrawer, openLedgerSyncActivationDrawer } =
    useContactsLedgerSyncActivationDrawer();
  const [isLedgerSyncIntroductionOpen, setIsLedgerSyncIntroductionOpen] = useState(false);
  const { deviceIntents, dieProps, isDeviceSheetRequested, dismissDeviceSheet } =
    useContactsIntentsOrchestrator({
      intents: contactsIntentLWMDefinitions,
      getLiveConfigMinVersion: getMinVersion,
      retainUntilSheetDismissed: true,
    });
  const emptyContact = useEmptyContactDetail(route.params.contactId);
  const populatedContactDetail = usePopulatedContactDetail(route.params.contactId);
  const {
    isOpen,
    selection,
    onOpenAddressDetail,
    onClose: onCloseAddressDetail,
  } = useContactAddressDetailDialog(populatedContactDetail);
  const contact = populatedContactDetail?.contact ?? emptyContact;
  const addressValidation = useContactsAddressValidationAdapter();
  const allContactsAddresses = useOtherContactsAddresses();
  const eligibleNetworkIds = useMemo(
    () =>
      resolveEligibleAddressCurrencyIds(
        eligibleAddressFamilies,
        undefined,
        excludedCurrencyIds,
        resolveCurrencyConfig,
      ),
    [eligibleAddressFamilies, excludedCurrencyIds],
  );
  const {
    state: addAddressFlowState,
    start: startAddAddress,
    completeCurrencySelection,
    updateAddress,
    updateAddressLabel,
    confirmAddress,
    continueFromName,
    completeConfirmation,
    goBack: goBackAddAddress,
    close: closeAddAddress,
  } = useAddAddressFlowViewModel({
    addressValidation,
    manualValidationDebounceMs: MANUAL_ADDRESS_VALIDATION_DEBOUNCE_MS,
    otherContactsAddresses: allContactsAddresses,
  });
  const completeAddressConfirmation = useCallback(
    async (flowState: Extract<AddAddressFlowState, { status: "confirmationRequired" }>) => {
      if (contact === undefined || isCompletingAddressConfirmation.current) {
        return;
      }

      isCompletingAddressConfirmation.current = true;
      try {
        const config = resolveCurrencyConfig(flowState.selectedCurrencyId);

        const signedAddress = await deviceIntents.registerExternalAddress({
          contact,
          currencyId: flowState.selectedCurrencyId,
          label: flowState.addressLabel.label,
          address: flowState.addressEntry.resolvedAddress,
          config,
        });
        const address = contactAddress({
          id: `address-${uuid()}`,
          currencyId: flowState.selectedCurrencyId,
          label: flowState.addressLabel.label,
          address: flowState.addressEntry.resolvedAddress,
          device: signedAddress.addressDeviceContext,
        });

        dispatch(
          addAddress({
            contactId: flowState.selectedContactId,
            address,
            deviceCredentials: signedAddress.deviceCredentials,
          }),
        );

        try {
          const { network, asset } = await resolveContactsCurrencyAnalytics(
            flowState.selectedCurrencyId,
            contactsCurrencyAnalyticsDependencies,
          );
          const inputMethod = flowState.addressEntry.inputMethod ?? "manual";

          analytics.trackEvent(CONTACTS_TRACK_EVENTS.ADDRESS_ADDED, {
            source: CONTACTS_EVENT_SOURCE.ADD_ADDRESS,
            network,
            asset,
            inputMethod,
            isEns: inputMethod === "ens",
            flow: CONTACTS_FLOW.CONTACTS,
          });
        } catch {
          // Analytics enrichment is best-effort and must not affect the user flow.
        }
        completeConfirmation();
      } catch (error) {
        closeAddAddress();
        console.warn("Failed to complete add-address confirmation", error);
      } finally {
        isCompletingAddressConfirmation.current = false;
      }
    },
    [analytics, closeAddAddress, completeConfirmation, contact, deviceIntents, dispatch],
  );
  const startAddAddressForContact = useCallback(() => {
    if (!contact || eligibleNetworkIds.length === 0) return;

    trackContactsAddAddressClick(analytics, contact.id, meContact.id);
    startAddAddress(contact);
  }, [analytics, contact, eligibleNetworkIds.length, meContact.id, startAddAddress]);
  const onAddAddress = useCallback(() => {
    if (!contact || eligibleNetworkIds.length === 0) return;

    const result = requestMutation({ kind: "addAddress", contactId: contact.id }, ledgerSyncStatus);
    if (result.status === "allowed") {
      startAddAddressForContact();
    } else if (result.status === "blocked") {
      setIsLedgerSyncIntroductionOpen(true);
    }
  }, [
    contact,
    eligibleNetworkIds.length,
    ledgerSyncStatus,
    requestMutation,
    startAddAddressForContact,
  ]);
  const onCurrencySelected = useCallback<ContactsAddAddressFlowDrawerProps["onCurrencySelected"]>(
    selection => {
      if (addAddressFlowState.status === "selectingCurrency") {
        completeCurrencySelection(addAddressFlowState.selectedContactId, selection);
      }
    },
    [addAddressFlowState, completeCurrencySelection],
  );
  const onOpenLedgerWalletAccounts = useCallback(() => {
    navigation.navigate(NavigatorName.Accounts, {
      screen: ScreenName.CryptoAddresses,
      params: {
        sourceScreenName: ScreenName.MyWalletContactDetail,
      },
    });
  }, [navigation]);
  const onActivateLedgerSync = useCallback(() => {
    trackContactsLedgerSyncActivate(analytics);
    dismissPendingIntent();
    setIsLedgerSyncIntroductionOpen(false);
    openLedgerSyncActivationDrawer();
  }, [analytics, dismissPendingIntent, openLedgerSyncActivationDrawer]);
  const onDismissLedgerSyncIntroduction = useCallback(() => {
    trackContactsLedgerSyncDismiss(analytics);
    dismissPendingIntent();
    setIsLedgerSyncIntroductionOpen(false);
  }, [analytics, dismissPendingIntent]);
  useEffect(() => {
    if (!isContactsLedgerSyncActivationRequired(ledgerSyncStatus)) {
      dismissPendingIntent();
      setIsLedgerSyncIntroductionOpen(false);
    }
  }, [dismissPendingIntent, ledgerSyncStatus]);
  const onAddressChange = useCallback(
    (value: string, inputMethod: AddAddressInputSource) => {
      void updateAddress(value, inputMethod);
    },
    [updateAddress],
  );
  const onAddressNameChange = useCallback(
    (value: string) => {
      updateAddressLabel(value);
    },
    [updateAddressLabel],
  );
  const onQrCodeClick = useCallback(() => {
    navigation.navigate(ScreenName.ScanRecipient, {
      onScanned: value => {
        void updateAddress(value, "qr_code");
      },
    });
  }, [navigation, updateAddress]);
  const onContinueFromName = useCallback(() => {
    if (addAddressFlowState.status === "namingAddress") {
      const currencyId = addAddressFlowState.selectedCurrencyId;
      const inputMethod = addAddressFlowState.addressEntry.inputMethod ?? "manual";

      void resolveContactsCurrencyAnalytics(currencyId, contactsCurrencyAnalyticsDependencies)
        .then(({ network, asset }) => {
          analytics.trackEvent(CONTACTS_TRACK_EVENTS.BUTTON_CLICKED, {
            source: CONTACTS_EVENT_SOURCE.ADD_ADDRESS,
            button: CONTACTS_TRACKING_BUTTON.saveAddress,
            page: CONTACTS_PAGE_PROPERTY.CONTACT_DETAIL,
            network,
            asset,
            inputMethod,
            flow: CONTACTS_FLOW.CONTACTS,
          });
        })
        .catch(() => {
          // Analytics enrichment is best-effort and must not affect the user flow.
        });
    }

    if (
      addAddressFlowState.status === "namingAddress" &&
      addAddressFlowState.entryMode === "mad" &&
      addAddressFlowState.addressLabel.status === "valid"
    ) {
      closeAddAddress();
      void completeAddressConfirmation({
        ...addAddressFlowState,
        addressEntry: addAddressFlowState.addressEntry,
        addressLabel: addAddressFlowState.addressLabel,
        status: "confirmationRequired",
      });
      return;
    }

    continueFromName();
  }, [
    addAddressFlowState,
    analytics,
    closeAddAddress,
    completeAddressConfirmation,
    continueFromName,
  ]);
  const detailSharedState = useContactDetailSharedState(route.params.contactId);
  const deleteSheetWasOpenRef = useRef(false);
  const contactMissingRef = useRef(false);
  const navigatedAfterDeleteRef = useRef(false);
  const [deleteSheetDismissed, setDeleteSheetDismissed] = useState(false);
  const returnToContacts = useCallback(() => {
    navigatedAfterDeleteRef.current = true;
    navigation.popTo(ScreenName.MyWalletContacts);
  }, [navigation]);
  const onDeleteSheetDismissed = useCallback(() => {
    const leave = deleteSheetWasOpenRef.current && contactMissingRef.current;
    deleteSheetWasOpenRef.current = false;
    setDeleteSheetDismissed(true);
    if (!leave) return;
    returnToContacts();
  }, [returnToContacts]);
  const onDeleteSuccess = useCallback(() => {
    if (deleteSheetWasOpenRef.current) return;
    returnToContacts();
  }, [returnToContacts]);
  const addressDetailAsset = selection?.network?.networkTicker;
  const addressDetailNetwork = selection?.network?.networkName;
  const editDeleteFlow = useContactDetailEditDeleteAdapter(
    route.params.contactId,
    onDeleteSuccess,
    deviceIntents,
  );
  const addressDetailActions = useContactAddressDetailActionsAdapter(
    route.params.contactId,
    selection?.row?.addressId,
    onCloseAddressDetail,
    deviceIntents,
    addressDetailAsset,
    addressDetailNetwork,
  );
  const isAddressDetailActionSheetOpen =
    addressDetailActions.deleteSheet.isOpen ||
    addressDetailActions.renameSheet.isOpen ||
    addressDetailActions.signerMismatchSheet.isOpen;
  const onCloseAddressDetailSheet = useCallback(() => {
    if (isAddressDetailActionSheetOpen) {
      return;
    }

    onCloseAddressDetail();
  }, [isAddressDetailActionSheetOpen, onCloseAddressDetail]);
  if (editDeleteFlow.deleteSheet.isOpen) {
    deleteSheetWasOpenRef.current = true;
  }
  const contactMissing = !isEnabled || !contact;
  contactMissingRef.current = contactMissing;
  const waitingForDeleteSheet =
    contactMissing && deleteSheetWasOpenRef.current && !deleteSheetDismissed;
  const shouldRedirect = contactMissing && !waitingForDeleteSheet;

  useEffect(() => {
    if (editDeleteFlow.deleteSheet.isOpen && deleteSheetDismissed) {
      setDeleteSheetDismissed(false);
    }
  }, [deleteSheetDismissed, editDeleteFlow.deleteSheet.isOpen]);

  const isDeleteSheetOpen = editDeleteFlow.deleteSheet.isOpen;
  const cancelDeleteSheet = editDeleteFlow.deleteSheet.onCancel;

  useEffect(() => {
    if (!waitingForDeleteSheet || !isDeleteSheetOpen) {
      return;
    }

    cancelDeleteSheet();
  }, [cancelDeleteSheet, isDeleteSheetOpen, waitingForDeleteSheet]);

  useEffect(() => {
    if (shouldRedirect) {
      return;
    }

    const contactId = route.params.contactId;

    if (trackedContactDetailId.current === contactId) {
      return;
    }

    trackedContactDetailId.current = contactId;
    analytics.trackPage(CONTACTS_PAGE_EVENTS.CONTACT_DETAIL, {
      source: CONTACTS_EVENT_SOURCE.CONTACT_DETAIL,
      isSelf: contactId === meContact.id,
    });
  }, [analytics, meContact.id, route.params.contactId, shouldRedirect]);

  useEffect(() => {
    if (shouldRedirect) {
      return;
    }

    const addressKey =
      isOpen && selection ? `${selection.row.addressId}:${selection.network.networkId}` : undefined;

    if (addressKey === undefined || trackedAddressDetailId.current === addressKey) {
      return;
    }

    trackedAddressDetailId.current = addressKey;
    analytics.trackPage(CONTACTS_PAGE_EVENTS.ADDRESS_DETAIL, {
      source: CONTACTS_EVENT_SOURCE.ADDRESS_DETAIL,
      network: selection!.network.networkName,
      asset: selection!.network.networkTicker,
    });
  }, [analytics, isOpen, selection, shouldRedirect]);

  useEffect(() => {
    if (!isOpen) {
      trackedAddressDetailId.current = undefined;
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (shouldRedirect && !navigatedAfterDeleteRef.current) {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.replace(ScreenName.MyWallet);
      }
    }
  }, [navigation, shouldRedirect]);

  const getDisplayName = useContactDisplayName();

  if (waitingForDeleteSheet) {
    return {
      status: "closing-delete-sheet",
      editDeleteFlow,
      onDeleteSheetDismissed,
    };
  }

  if (!isEnabled || !contact) {
    return { status: "redirecting" };
  }

  const pageProps: ContactDetailViewProps = {
    contact,
    meAvatarUrl,
    onAddAddress,
    ledgerWalletAccountsIntent: detailSharedState?.ledgerWalletAccountsIntent,
    onOpenLedgerWalletAccounts,
    ...(populatedContactDetail
      ? {
          addressGroups: populatedContactDetail.addressGroups,
          onOpenAddressDetail,
        }
      : {}),
  };

  return {
    status: "ready",
    addAddressFlowState,
    addAddressFlowProps: {
      state: addAddressFlowState,
      eligibleNetworkIds,
      onAddressChange,
      onAddressNameChange,
      onAddressConfirm: confirmAddress,
      onBack: goBackAddAddress,
      onClose: closeAddAddress,
      onContinueFromName,
      onCurrencySelected,
      onQrCodeClick,
    },
    pageProps,
    addressDetailDialog: {
      isOpen,
      contactName: getDisplayName(contact),
      row: selection?.row,
      network: selection?.network,
      onClose: onCloseAddressDetailSheet,
      ...addressDetailActions.addressDetailDialog,
    },
    isAddressDetailActionSheetOpen,
    addressDetailActions,
    editDeleteFlow,
    ledgerSyncIntroduction: {
      isOpen:
        isContactsLedgerSyncActivationRequired(ledgerSyncStatus) && isLedgerSyncIntroductionOpen,
      onActivate: onActivateLedgerSync,
      onDismiss: onDismissLedgerSyncIntroduction,
    },
    ledgerSyncActivationDrawer,
    dieProps,
    isDeviceSheetRequested,
    onDeviceSheetDismissed: dismissDeviceSheet,
    onDeleteSheetDismissed,
  };
}
