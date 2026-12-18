import React, { useState, useCallback, useEffect } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { getAccountCurrency } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import logger from "~/renderer/logger";
import Modal from "~/renderer/components/Modal";
import Body, { StepId } from "./Body";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { accountsSelector } from "~/renderer/reducers/accounts";
import { useTrackReceiveFlow } from "~/renderer/analytics/hooks/useTrackReceiveFlow";
import { trackingEnabledSelector } from "~/renderer/reducers/settings";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import { HOOKS_TRACKING_LOCATIONS } from "~/renderer/analytics/hooks/variables";
import { closeModal } from "~/renderer/actions/modals";
import { setOriginFlow } from "~/renderer/analytics/originFlow";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import { useOpenAssetFlow } from "LLD/features/ModularDialog/hooks/useOpenAssetFlow";
import { ReceiveOptionsDialog } from "LLD/features/Receive";
import { showsReceiveOptions } from "@features/flow-receive";
import { openReceiveFromLegacyModal } from "~/renderer/modals/Receive/openReceiveFromLegacyModal";
import { GlobalModalData } from "../types";
import {
  onboardingReceiveFlowSelector,
  setIsOnboardingReceiveFlow,
} from "~/renderer/reducers/onboarding";

type State = {
  stepId: StepId;
  isAddressVerified: boolean | undefined | null;
  verifyAddressError: Error | undefined | null;
};

function getInitialState(showsOptions: boolean, isOnboardingFlow?: boolean): State {
  return {
    stepId: !isOnboardingFlow && showsOptions ? "receiveOptions" : "account",
    isAddressVerified: null,
    verifyAddressError: null,
  };
}

const ReceiveModal = (props: GlobalModalData["MODAL_RECEIVE"]) => {
  const noahFeature = useFeature("noah");
  const newReceiveFlow = useFeature("newReceiveFlow");
  const isOnboardingReceiveFlow = useSelector(onboardingReceiveFlowSelector);
  const showsOptions = showsReceiveOptions({
    noah: noahFeature ?? undefined,
    shouldUseReceiveOptions: props?.shouldUseReceiveOptions,
    accountAssetId: props?.account ? getAccountCurrency(props.account).id : undefined,
    pageAssetIds: props?.currencyIds,
  });
  const initialState = getInitialState(showsOptions, isOnboardingReceiveFlow);
  const [state, setState] = useState<State>(() => initialState);

  const { stepId, isAddressVerified, verifyAddressError } = state;

  const device = useSelector(getCurrentDevice);

  useTrackReceiveFlow({
    location: HOOKS_TRACKING_LOCATIONS.receiveModal,
    device,
    verifyAddressError,
    isTrackingEnabled: useSelector(trackingEnabledSelector),
  });

  const setStepId = useCallback((newStepId: State["stepId"]) => {
    setState(prevState => ({ ...prevState, stepId: newStepId }));
  }, []);

  const setIsAddressVerified = useCallback((newIsAddressVerified: State["isAddressVerified"]) => {
    setState(prevState => ({ ...prevState, isAddressVerified: newIsAddressVerified }));
  }, []);

  const setVerifyAddressError = useCallback(
    (newVerifyAddressError: State["verifyAddressError"]) => {
      setState(prevState => ({ ...prevState, verifyAddressError: newVerifyAddressError }));
    },
    [],
  );

  const handleReset = useCallback(() => {
    setStepId(initialState.stepId);
    setIsAddressVerified(initialState.isAddressVerified);
    setVerifyAddressError(initialState.verifyAddressError);
  }, [initialState, setStepId, setIsAddressVerified, setVerifyAddressError]);

  // kept stable: a new identity on every render re-triggers the address verification
  const handleChangeAddressVerified = useCallback(
    (isAddressVerified?: boolean | null, err?: Error | null) => {
      if (err && err.name !== "UserRefusedAddress" && err.name !== "UserRefusedOnDevice") {
        logger.critical(err);
      }
      setIsAddressVerified(isAddressVerified);
      setVerifyAddressError(err);
    },
    [setIsAddressVerified, setVerifyAddressError],
  );

  // Making sure at least one account exists, if not, redirecting to the add account modal
  const accounts = useSelector(accountsSelector);

  const hasAccounts = !!accounts.length;

  const { openAssetFlow } = useOpenAssetFlow(
    { location: ModularDrawerLocation.ADD_ACCOUNT },
    "receive",
    "MODAL_RECEIVE",
  );

  const dispatch = useDispatch();

  useEffect(() => {
    setOriginFlow(HOOKS_TRACKING_LOCATIONS.receiveModal);
  }, []);

  const openAddAccounts = useCallback(() => {
    openAssetFlow();
    dispatch(closeModal("MODAL_RECEIVE"));
  }, [dispatch, openAssetFlow]);

  const handleClose = useCallback(
    (success = false) => {
      if (isOnboardingReceiveFlow) {
        dispatch(setIsOnboardingReceiveFlow({ isFlow: false, isSuccess: success }));
      }
      dispatch(closeModal("MODAL_RECEIVE"));
    },
    [dispatch, isOnboardingReceiveFlow],
  );

  useEffect(() => {
    if (!hasAccounts) {
      openAddAccounts();
    }
  }, [dispatch, hasAccounts, openAddAccounts, setStepId]);

  if (!hasAccounts) return null;

  // With the new receive flow, "crypto" goes back to its routing, without these options again.
  const handleGoToCrypto = () => {
    if (!newReceiveFlow?.enabled) {
      setStepId("account");
      return;
    }
    const { account, parentAccount, currencyIds, ...data } = props ?? {};
    const preselected = account ? { account, parentAccount } : undefined;
    dispatch(closeModal("MODAL_RECEIVE"));
    void dispatch(
      openReceiveFromLegacyModal({
        ...data,
        shouldUseReceiveOptions: false,
        ...(currencyIds ? { currencyIds, legacyAccount: preselected } : preselected),
      }),
    );
  };

  if (stepId === "receiveOptions") {
    return (
      <ReceiveOptionsDialog
        onClose={() => handleClose(false)}
        onGoToAccount={handleGoToCrypto}
        sourcePage={props?.sourcePage}
      />
    );
  }

  const isModalLocked = stepId === "receive" && isAddressVerified === null;

  return (
    <Modal
      name="MODAL_RECEIVE"
      centered
      onHide={handleReset}
      preventBackdropClick={isModalLocked}
      render={({ data, onClose }) => (
        <Body
          onClose={onClose}
          stepId={stepId}
          isAddressVerified={isAddressVerified}
          verifyAddressError={verifyAddressError}
          onChangeAddressVerified={handleChangeAddressVerified}
          onChangeStepId={setStepId}
          params={data || {}}
        />
      )}
    />
  );
};

export default ReceiveModal;
