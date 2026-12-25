import { SEND_FLOW_STEP, type SendFlowStep } from "@ledgerhq/live-common/flows/send/types";
import { SPONSORED_PHASE } from "@ledgerhq/live-common/flows/send/sponsored/types";
import { decodeURIScheme } from "@ledgerhq/live-common/currencies/index";
import { resolveCurrencyConfig } from "@ledgerhq/live-common/flows/send/utils/resolveCurrencyConfig";
import { t } from "~/renderer/i18n/init";
import { useMemo, useCallback, useRef, useState } from "react";
import { useFlowWizard } from "../../FlowWizard/FlowWizardContext";
import { getRecipientSearchPrefillValue } from "@ledgerhq/live-common/flows/send/utils";
import { getMemoFamilyCurrencyId } from "@ledgerhq/live-common/flows/send/utils/memoFamilyCurrencyId";
import { getRecipientHeaderPresentation } from "@ledgerhq/live-common/flows/send/recipient/utils/getRecipientHeaderPresentation";
import type { RecipientHeaderContact } from "@ledgerhq/live-common/flows/send/recipient/utils/getRecipientHeaderPresentation";
import { useMyAvatarUrl } from "@features/platform-avatar";
import {
  isEligibleAddressCurrency,
  useContactsFeature,
  useContactDisplayName,
  type ContactAvatarProps,
} from "@features/platform-contacts";
import { selectContacts } from "@domain/entity-contact";
import { useFeature } from "@features/platform-feature-flags";
import { useSelector } from "LLD/hooks/redux";
import { buildTransactionPatchFromURIScheme } from "@ledgerhq/live-common/flows/send/utils/uriScheme";
import { sendFeatures } from "@ledgerhq/live-common/bridge/descriptor/send/features";
import {
  SendFlowBusinessContext,
  useSendFlowActions,
  useSendFlowData,
} from "../context/SendFlowContext";
import type { SendStepConfig, SponsoredSignatureStep } from "../types";
import BigNumber from "bignumber.js";
import { useMaybeAccountName } from "~/renderer/reducers/wallet";
import { track, trackPage } from "@shared/analytics";
import { useDeviceBlocked } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { useSendFlowTrackingProperties } from "../hooks/useSendFlowTrackingProperties";
import { useRecipientScanner } from "../context/RecipientScannerContext";
import { useRecipientContactSelection } from "../context/RecipientContactSelectionContext";
import { useAddNewContactHeaderState } from "../context/AddNewContactHeaderContext";
import { useSendFlowTracking } from "../context/SendFlowTrackingContext";
import { useSponsoredSend } from "../context/SponsoredSendContext";
import { getSendFlowTrackingPage } from "../utils/contactTracking";
import { SPONSORED_SIGNATURE_COUNT, SPONSORED_TRANSFER_SIGNATURE_HEADER } from "../constants";

type UseSendHeaderModelParams = Readonly<{
  availableText: string;
  resetViewState: () => void;
}>;
type UseSendHeaderModelResult = Readonly<{
  addressInputValue: string | undefined;
  descriptionText: string | undefined;
  handleBack: () => void;
  handleClose: () => void;
  handleRecipientInputClick: () => void;
  handleRecipientInputChange: (value: string) => void;
  handleRecipientPaste: () => void;
  handleQrCodeClick: () => void;
  handleQrScannerError: (error: Error) => void;
  handleScanPicked: (code: string) => void;
  isScannerOpen: boolean;
  recipientContact: RecipientHeaderContact | undefined;
  meAvatarUrl: ContactAvatarProps["meAvatarUrl"];
  recipientPlaceholder: string;
  showBackButton: boolean;
  showRecipientInput: boolean;
  showMemoControls: boolean;
  title: string | undefined;
  transactionErrorName: string | undefined;
  transactionError: Error | undefined;
}>;

function getRecipientPlaceholderKey({
  supportsDomain,
  canSearchContacts,
}: Readonly<{ supportsDomain: boolean; canSearchContacts: boolean }>): string {
  if (canSearchContacts) {
    return supportsDomain
      ? "newSendFlow.placeholderWithContacts"
      : "newSendFlow.placeholderNoEnsWithContacts";
  }
  return supportsDomain ? "newSendFlow.placeholder" : "newSendFlow.placeholderNoENS";
}

function resolveHeaderTitle({
  isSelectingContactAddress,
  showTitle,
  sponsoredSignatureStep,
  titleKey,
  currencyName,
  memoLabel,
}: Readonly<{
  isSelectingContactAddress: boolean;
  showTitle: boolean;
  sponsoredSignatureStep: SponsoredSignatureStep | undefined;
  titleKey: string;
  currencyName: string;
  memoLabel: string;
}>): string {
  if (isSelectingContactAddress) return t("newSendFlow.selectAddress");
  if (!showTitle) return "";
  if (sponsoredSignatureStep) {
    return t("newSendFlow.stepRange", {
      currentStep: sponsoredSignatureStep,
      totalSteps: SPONSORED_SIGNATURE_COUNT,
    });
  }
  return t(titleKey, { currency: currencyName, memoLabel });
}

function resolveHeaderDescription({
  isSelectingContactAddress,
  selectedContactName,
  showTitle,
  showAvailable,
  accountSummary,
}: Readonly<{
  isSelectingContactAddress: boolean;
  selectedContactName: string | undefined;
  showTitle: boolean;
  showAvailable: boolean;
  accountSummary: string;
}>): string {
  if (isSelectingContactAddress) return selectedContactName ?? "";
  if (showTitle && showAvailable && accountSummary) return accountSummary;
  return "";
}

/** Pinned on entering the signature step, like SignatureScreen pins the screen it mounts. */
function useIsSignatureInDeviceIntentDialog(isSignatureStep: boolean): boolean {
  const isDeviceIntentEnabled = useFeature("lwdNewSendFlowDeviceIntent")?.enabled === true;
  const [pinned, setPinned] = useState<boolean | null>(null);
  if (isSignatureStep && pinned === null) {
    setPinned(isDeviceIntentEnabled);
  } else if (!isSignatureStep && pinned !== null) {
    setPinned(null);
  }
  return pinned ?? isDeviceIntentEnabled;
}

export function useSendHeaderModel({
  availableText,
  resetViewState,
}: UseSendHeaderModelParams): UseSendHeaderModelResult {
  const wizard = useFlowWizard<SendFlowStep, SendFlowBusinessContext, SendStepConfig>();
  const { state, uiConfig, recipientSearch, isRecipientAddressComplete } = useSendFlowData();
  const { close, transaction } = useSendFlowActions();
  const isDeviceBlocked = useDeviceBlocked();
  const { isScannerOpen, closeScanner, toggleScanner } = useRecipientScanner();
  const { selectedContact, clearSelectedContact } = useRecipientContactSelection();
  const { recipientType, setInputMethod, trackMessage } = useSendFlowTracking();
  const addNewContactHeader = useAddNewContactHeaderState();
  const { state: sponsoredState } = useSponsoredSend();
  const isSignatureInDeviceIntentDialog = useIsSignatureInDeviceIntentDialog(
    wizard.currentStep === SEND_FLOW_STEP.SIGNATURE,
  );
  const {
    isEnabled: isContactsFeatureEnabled,
    eligibleAddressFamilies,
    excludedCurrencyIds,
  } = useContactsFeature("desktop");
  const contacts = useSelector(selectContacts);
  const meAvatarUrl = useMyAvatarUrl();

  const currencyName = state.account.currency?.ticker ?? "";
  const memoCurrencyId = getMemoFamilyCurrencyId(state.account.currency);
  const memoLabel = t([`families.${memoCurrencyId}.memo`, "common.memo"]);
  const accountName = useMaybeAccountName(state.account.account ?? undefined);

  const { navigation, currentStep } = wizard;
  const currentStepConfig =
    currentStep === SEND_FLOW_STEP.SIGNATURE &&
    sponsoredState.phase === SPONSORED_PHASE.TRANSFER &&
    !isSignatureInDeviceIntentDialog
      ? { ...wizard.currentStepConfig, ...SPONSORED_TRANSFER_SIGNATURE_HEADER }
      : wizard.currentStepConfig;
  const isRecipientStep = currentStep === SEND_FLOW_STEP.RECIPIENT;
  const isAmountStep = currentStep === SEND_FLOW_STEP.AMOUNT;
  const isContactAddressFlowStep =
    currentStep === SEND_FLOW_STEP.ADD_NEW_CONTACT ||
    currentStep === SEND_FLOW_STEP.ADD_TO_EXISTING_CONTACT;
  const isSelectingContactAddress = isRecipientStep && selectedContact !== undefined;
  const showRecipientInput =
    (currentStepConfig?.addressInput ?? false) && !isSelectingContactAddress;
  const recipientSupportsMemo = sendFeatures.hasMemoForRecipient(
    state.account.currency ?? undefined,
    recipientSearch.value,
  );
  const showMemoControls = Boolean(
    showRecipientInput &&
    recipientSupportsMemo &&
    recipientSearch.value.length > 0 &&
    isRecipientAddressComplete,
  );

  const trackingProperties = useSendFlowTrackingProperties();

  const hasFiredMemoPageViewRef = useRef(false);
  if (showMemoControls && !hasFiredMemoPageViewRef.current) {
    hasFiredMemoPageViewRef.current = true;
    trackPage({
      category: "Modal send - step memo",
      props: trackingProperties,
    });
  } else if (!showMemoControls) {
    hasFiredMemoPageViewRef.current = false;
  }

  const backTarget = currentStepConfig?.backTarget;

  const showBackButton = isSelectingContactAddress || navigation.canGoBack();

  const showTitle = currentStepConfig?.showTitle !== false;

  // Resolved from the send descriptor rather than a currency check, so this stays
  // family-agnostic: a currency with no balanceType config, or no pool selected yet,
  // yields `undefined` and the summary below degrades to its pre-existing shape.
  const poolLabel = useMemo(() => {
    const currency = state.account.currency;
    const accountLike = state.account.account;
    if (!currency || !accountLike) return undefined;

    const balanceTypeConfig = sendFeatures.getBalanceTypeConfig(currency);
    const selectedOptionId = balanceTypeConfig?.getSelectedOptionId(state.transaction.transaction);
    if (!balanceTypeConfig || !selectedOptionId) return undefined;

    const selectedOption = balanceTypeConfig
      .getOptions({ account: accountLike })
      .find(option => option.id === selectedOptionId);
    return selectedOption ? t(`newSendFlow.${selectedOption.translationKey}.title`) : undefined;
  }, [state.account.currency, state.account.account, state.transaction.transaction]);

  const accountSummary = useMemo(() => {
    const qualifiedName = poolLabel && accountName ? `${accountName} (${poolLabel})` : accountName;
    if (qualifiedName && availableText) return `${qualifiedName} · ${availableText}`;
    return qualifiedName || availableText || "";
  }, [accountName, availableText, poolLabel]);

  const titleKey = resolveContactFlowTitleKey({
    isContactAddressFlowStep,
    isAddressPhase: Boolean(addNewContactHeader.onAddressPhaseBack),
    addressPhaseTitleKey: addNewContactHeader.titleKey,
    stepTitleKey: currentStepConfig?.titleKey,
  });
  const showAvailable = currentStepConfig?.showAvailable ?? true;

  const title = resolveHeaderTitle({
    isSelectingContactAddress,
    showTitle,
    sponsoredSignatureStep: currentStepConfig?.sponsoredSignatureStep,
    titleKey,
    currencyName,
    memoLabel,
  });

  const descriptionText = resolveHeaderDescription({
    isSelectingContactAddress,
    selectedContactName: selectedContact?.name,
    showTitle,
    showAvailable,
    accountSummary,
  });

  const resetAmountStep = useCallback(() => {
    // Memo reset first: it writes a whole transaction derived from the one captured at
    // render time, so running it after the amount reset would restore the old amount.
    resetViewState();
    // Reset amount-related fields so they don't persist when the screen remounts
    transaction.updateTransaction(tx => ({
      ...tx,
      amount: new BigNumber(0),
      useAllAmount: false,
      feesStrategy: null,
    }));
  }, [resetViewState, transaction]);

  const handleBack = useCallback(() => {
    closeScanner();

    if (isSelectingContactAddress) {
      track("button_clicked", {
        button: "back",
        page: "select contact address",
        ...trackingProperties,
      });
      clearSelectedContact();
      return;
    }

    if (isContactAddressFlowStep && addNewContactHeader.onAddressPhaseBack) {
      addNewContactHeader.onAddressPhaseBack();
      return;
    }

    // Per-step state cleanup that runs regardless of whether navigation uses backTarget
    // or goToPreviousStep, so floating steps and regular steps are treated uniformly
    if (currentStep === SEND_FLOW_STEP.AMOUNT) {
      resetAmountStep();
    } else if (currentStep === SEND_FLOW_STEP.COIN_CONTROL) {
      // Reset UTXO exclusions so the selection doesn't bleed into the next visit
      transaction.updateTransaction(tx => {
        if (!("utxoStrategy" in tx)) return tx;
        return {
          ...tx,
          utxoStrategy: { ...tx.utxoStrategy, excludeUTXOs: [] },
        };
      });
    }

    if (backTarget) {
      navigation.goToStep(backTarget);
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goToPreviousStep();
    } else {
      close();
    }
  }, [
    addNewContactHeader,
    backTarget,
    clearSelectedContact,
    close,
    closeScanner,
    currentStep,
    isContactAddressFlowStep,
    isSelectingContactAddress,
    navigation,
    resetAmountStep,
    transaction,
    trackingProperties,
  ]);

  const handleClose = useCallback(() => {
    if (isDeviceBlocked) return;
    track("button_clicked", {
      button: "close",
      page: getSendFlowTrackingPage(currentStep, isSelectingContactAddress),
      recipientType,
      ...trackingProperties,
    });
    close();
  }, [
    close,
    currentStep,
    isDeviceBlocked,
    isSelectingContactAddress,
    recipientType,
    trackingProperties,
  ]);

  const recipientHeader = useMemo(
    () =>
      getRecipientHeaderPresentation({
        recipient:
          state.recipient ??
          (recipientSearch.value.trim() ? { address: recipientSearch.value.trim() } : null),
        contacts,
        currencyId: state.account.currency?.id,
        isContactsFeatureEnabled: isContactsFeatureEnabled && isAmountStep,
      }),
    [
      contacts,
      isAmountStep,
      isContactsFeatureEnabled,
      recipientSearch.value,
      state.account.currency?.id,
      state.recipient,
    ],
  );
  const getDisplayName = useContactDisplayName();
  const recipientLabel = recipientHeader.contact
    ? getDisplayName(recipientHeader.contact)
    : recipientHeader.recipientDisplayValue;

  const addressInputValue = useMemo(() => {
    if (isRecipientStep) return recipientSearch.value;
    if (isAmountStep) return recipientLabel;
    return recipientSearch.value;
  }, [isRecipientStep, isAmountStep, recipientLabel, recipientSearch.value]);

  const handleRecipientInputClick = useCallback(() => {
    if (!isAmountStep) return;

    const prefillValue = getRecipientSearchPrefillValue(state.recipient);
    if (prefillValue) {
      recipientSearch.setValue(prefillValue);
    }

    resetAmountStep();
    // Reset instead of push so Amount ⇄ Recipient round trips never stack in the back history.
    navigation.resetToStep(SEND_FLOW_STEP.RECIPIENT);
  }, [isAmountStep, navigation, recipientSearch, resetAmountStep, state.recipient]);

  const showScanner = isScannerOpen && isRecipientStep;

  const handleQrCodeClick = useCallback(() => {
    track(
      isScannerOpen ? "Send Flow QR Code Closed" : "Send Flow QR Code Opened",
      trackingProperties,
    );
    if (!isScannerOpen) {
      track("button_clicked", {
        button: "scan qr code",
        page: "step recipient",
        ...trackingProperties,
      });
    }
    toggleScanner();
  }, [isScannerOpen, toggleScanner, trackingProperties]);

  const handleQrScannerError = useCallback(
    (error: Error) => {
      trackMessage({
        account: state.account.account,
        parentAccount: state.account.parentAccount,
        step: SEND_FLOW_STEP.RECIPIENT,
        message: {
          messageId: error.name,
          messageType: "error",
        },
        metadata: {
          recipientType,
          recipientLength: recipientSearch.value.length,
        },
      });
    },
    [
      recipientSearch.value.length,
      recipientType,
      state.account.account,
      state.account.parentAccount,
      trackMessage,
    ],
  );

  const pastedInputRef = useRef(false);
  const handleRecipientPaste = useCallback(() => {
    pastedInputRef.current = true;
    setInputMethod("paste");
    track("button_clicked", {
      button: "paste",
      page: "step recipient",
      ...trackingProperties,
    });
  }, [setInputMethod, trackingProperties]);

  const handleRecipientInputChange = useCallback(
    (value: string) => {
      if (pastedInputRef.current) {
        pastedInputRef.current = false;
      } else {
        setInputMethod("manual");
      }
      recipientSearch.setValue(value);
      if (value.length > 0) closeScanner();
    },
    [closeScanner, recipientSearch, setInputMethod],
  );

  const handleScanPicked = useCallback(
    (code: string) => {
      const decoded = decodeURIScheme(code);
      setInputMethod("qr_code");
      recipientSearch.setValue(decoded.address);

      const currentTransaction = state.transaction.transaction;
      if (currentTransaction) {
        const patch = buildTransactionPatchFromURIScheme(currentTransaction, decoded);
        if (Object.keys(patch).length > 0) {
          transaction.updateTransaction(tx => ({ ...tx, ...patch }) as typeof tx);
        }
      }

      closeScanner();
    },
    [closeScanner, recipientSearch, setInputMethod, state.transaction.transaction, transaction],
  );

  const transactionError = state.transaction.status?.errors?.transaction;
  const transactionErrorName = transactionError?.name;

  const config = resolveCurrencyConfig(state.account.currency?.id);
  const canSearchContacts =
    isContactsFeatureEnabled &&
    isEligibleAddressCurrency(
      eligibleAddressFamilies,
      state.account.currency ?? undefined,
      excludedCurrencyIds,
      config,
    );
  const recipientPlaceholder = t(
    getRecipientPlaceholderKey({
      supportsDomain: uiConfig.recipientSupportsDomain,
      canSearchContacts,
    }),
  );

  return {
    addressInputValue,
    descriptionText,
    handleBack,
    handleClose,
    handleRecipientInputClick,
    handleRecipientInputChange,
    handleRecipientPaste,
    handleQrCodeClick,
    handleQrScannerError,
    handleScanPicked,
    isScannerOpen: showScanner,
    recipientContact: recipientHeader.contact,
    meAvatarUrl,
    recipientPlaceholder,
    showBackButton,
    showMemoControls,
    showRecipientInput,
    title,
    transactionErrorName,
    transactionError: transactionError instanceof Error ? transactionError : undefined,
  };
}

function resolveContactFlowTitleKey({
  isContactAddressFlowStep,
  isAddressPhase,
  addressPhaseTitleKey,
  stepTitleKey,
}: Readonly<{
  isContactAddressFlowStep: boolean;
  isAddressPhase: boolean;
  addressPhaseTitleKey: string;
  stepTitleKey: string | undefined;
}>): string {
  if (isContactAddressFlowStep && isAddressPhase) {
    return addressPhaseTitleKey;
  }

  if (isContactAddressFlowStep) {
    return stepTitleKey ?? addressPhaseTitleKey;
  }

  return stepTitleKey ?? "newSendFlow.title";
}
