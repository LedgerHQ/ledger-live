import type { ConcordiumCurrencyBridge } from "@ledgerhq/coin-concordium";
import { AccountOnboardStatus, ConcordiumPairingProgress } from "@ledgerhq/coin-concordium/types";
import {
  setWalletConnect,
  ConcordiumWalletConnect,
  clearWalletConnect,
} from "@ledgerhq/coin-concordium/network/walletConnect";
import { getConcordiumBridge } from "@ledgerhq/live-common/families/concordium/bridgeHelper";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { addAccountsAction } from "@ledgerhq/live-common/account/addAccounts";
import { CryptoCurrency } from "@domain/entity-currency-crypto";
import { Account } from "@ledgerhq/types-live";
import { log } from "@ledgerhq/logs";
import { TFunction } from "i18next";
import invariant from "invariant";
import React, { PureComponent } from "react";
import { Trans, withTranslation } from "react-i18next";
import { connect } from "react-redux";
import { compose } from "redux";
import type { State as AppState } from "~/renderer/reducers";
import { Subscription } from "rxjs";
import { closeModal } from "~/renderer/actions/modals";
import Modal from "~/renderer/components/Modal";
import Stepper from "~/renderer/components/Stepper";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import { accountsSelector } from "~/renderer/reducers/accounts";
import ConnectDeviceScreen from "./components/ConnectDeviceScreen";
import StepCreate from "./components/StepCreate";
import StepCreateFooter from "./components/StepCreateFooter";
import StepFinish from "./components/StepFinish";
import StepFinishFooter from "./components/StepFinishFooter";
import StepOnboard from "./components/StepOnboard";
import StepOnboardFooter from "./components/StepOnboardFooter";
import { OnboardingResult, StepId, StepProps } from "./types";
import { extractErrorMessage, toError } from "./utils/errorExtraction";
import {
  getCreatableAccount,
  getImportableAccounts,
  resolveCreatableAccountName,
  prepareAccountsForAdding,
} from "./utils/accounts";
import { getConfirmationCode, shouldRetryPairing, handlePairingProgress } from "./utils/pairing";
import { STEP_TRANSITION_TIMEOUT } from "./constants";
import { handleOnboardingProgress } from "./utils/onboarding";

const mapStateToProps = (state: AppState, { sessionDevice }: UserProps) => ({
  device: sessionDevice ?? getCurrentDevice(state),
  existingAccounts: accountsSelector(state),
});

const mapDispatchToProps = {
  closeModal,
  addAccountsAction,
};

export type UserProps = {
  currency: CryptoCurrency | null;
  editedNames: { [accountId: string]: string };
  selectedAccounts: Account[];
  onAccountsAdded?: (accounts: Account[]) => void;
  sessionDevice?: Device;
};

type ReduxProps = {
  device: Device | null | undefined;
  existingAccounts: Account[];
};

export type Props = {
  t: TFunction;
  closeModal: typeof closeModal;
  addAccountsAction: typeof addAccountsAction;
} & UserProps &
  ReduxProps;

type State = {
  confirmationCode?: string | null;
  error: Error | null;
  isPairing: boolean;
  isProcessing: boolean;
  lastSeenDevice: Device | null;
  onboardingResult: OnboardingResult | undefined;
  onboardingStatus: AccountOnboardStatus;
  sessionTopic?: string | null;
  stepId: StepId;
  walletConnectUri?: string | null;
};

class OnboardModal extends PureComponent<Props, State> {
  state: State;

  concordiumWalletConnect: ConcordiumWalletConnect | null = null;
  concordiumBridge: ConcordiumCurrencyBridge | null = null;
  private concordiumBridgePromise: Promise<ConcordiumCurrencyBridge> | null = null;
  pairingSubscription: Subscription | null = null;
  onboardingSubscription: Subscription | null = null;
  stepTransitionTimeout: NodeJS.Timeout | null = null;
  pairingExpiredRetryCount = 0;
  private mounted = false;

  readonly STEPS = [
    {
      id: StepId.ONBOARD,
      label: <Trans i18nKey="families.concordium.addAccount.identity.title" />,
      component: StepOnboard,
      footer: StepOnboardFooter,
    },
    {
      id: StepId.CREATE,
      label: <Trans i18nKey="families.concordium.addAccount.create.title" />,
      component: StepCreate,
      footer: StepCreateFooter,
    },
    {
      id: StepId.FINISH,
      label: <Trans i18nKey="families.concordium.addAccount.finish.title" />,
      component: StepFinish,
      footer: StepFinishFooter,
    },
  ];

  constructor(props: Props) {
    super(props);

    this.state = {
      confirmationCode: null,
      error: null,
      isPairing: false,
      isProcessing: false,
      lastSeenDevice: props.device ?? null,
      onboardingResult: undefined,
      onboardingStatus: AccountOnboardStatus.INIT,
      sessionTopic: null,
      stepId: StepId.ONBOARD,
      walletConnectUri: null,
    };
  }

  async componentDidMount() {
    this.mounted = true;
    this.concordiumWalletConnect = setWalletConnect();
    if (this.props.currency) {
      this.concordiumBridgePromise = getConcordiumBridge(this.props.currency);
      try {
        this.concordiumBridge = await this.concordiumBridgePromise;
      } catch (error) {
        this.concordiumBridgePromise = null;
        if (!this.mounted) return;
        this.setState({ error: toError(error) });
        return;
      }
      if (!this.mounted) return;
    }
  }

  private async ensureBridgeReady(): Promise<boolean> {
    if (this.concordiumBridge) return true;
    if (!this.concordiumBridgePromise) return true;
    try {
      this.concordiumBridge = await this.concordiumBridgePromise;
      return true;
    } catch (error) {
      this.concordiumBridgePromise = null;
      this.setState({ error: toError(error) });
      return false;
    }
  }

  componentDidUpdate(prevProps: Props) {
    const { device } = this.props;
    const { device: prevDevice } = prevProps;

    if (device && device !== prevDevice) {
      this.setState({ lastSeenDevice: device });
    }

    if (!device && prevDevice) {
      this.handleDeviceDisconnection();
    }

    if (device && !prevDevice) {
      this.handleDeviceReconnection();
    }
  }

  componentWillUnmount() {
    this.mounted = false;
    this.clearStepTransitionTimeout();
    this.clearPairingSubscription();
    this.clearOnboardingSubscription();
    this.concordiumWalletConnect?.disconnectAllSessions();
    clearWalletConnect();
    this.concordiumWalletConnect = null;
  }

  transitionTo = (stepId: StepId) => this.setState({ stepId });

  clearStepTransitionTimeout = () => {
    if (!this.stepTransitionTimeout) return;

    clearTimeout(this.stepTransitionTimeout);
    this.stepTransitionTimeout = null;
  };

  setStateWithTimeout = (newState: Partial<State>) => {
    this.clearStepTransitionTimeout();

    this.stepTransitionTimeout = setTimeout(() => {
      if (this.mounted) {
        this.setState(
          prev => ({ ...prev, ...newState }),
          () => this.clearStepTransitionTimeout(),
        );
      }
    }, STEP_TRANSITION_TIMEOUT);
  };

  handleDeviceDisconnection = () => {
    this.clearStepTransitionTimeout();
    this.clearPairingSubscription();
    this.clearOnboardingSubscription();
  };

  handleDeviceReconnection = async () => {
    await this.concordiumWalletConnect?.disconnectAllSessions();

    this.setState({
      isPairing: false,
      onboardingResult: undefined,
      onboardingStatus: AccountOnboardStatus.INIT,
      sessionTopic: null,
      stepId: StepId.ONBOARD,
      walletConnectUri: null,
    });
  };

  clearPairingSubscription = () => {
    if (!this.pairingSubscription) return;
    this.pairingSubscription.unsubscribe();
    this.pairingSubscription = null;
  };

  handlePair = async (isRetry = false) => {
    this.clearPairingSubscription();

    const { currency, device } = this.props;

    if (!(await this.ensureBridgeReady())) return;
    invariant(this.concordiumBridge, "concordiumBridge is required");
    invariant(device, "device is required");
    invariant(currency, "currency is required");

    if (!isRetry) {
      this.pairingExpiredRetryCount = 0;
    }

    this.setState({
      error: null,
      isPairing: true,
      onboardingStatus: AccountOnboardStatus.INIT,
      sessionTopic: null,
      stepId: StepId.ONBOARD,
      walletConnectUri: null,
    });

    this.pairingSubscription = this.concordiumBridge
      .pairWalletConnect(currency.id, device.deviceId)
      .subscribe({
        next: (data: ConcordiumPairingProgress) => {
          const stateUpdate = handlePairingProgress(data);
          if (stateUpdate) {
            this.setStateWithTimeout(stateUpdate);
          }
        },
        complete: this.clearPairingSubscription,
        error: (error: unknown) => {
          if (shouldRetryPairing(error, this.pairingExpiredRetryCount)) {
            this.pairingExpiredRetryCount++;
            log("concordium-onboarding", "pairing expired, retrying", {
              attempt: this.pairingExpiredRetryCount,
              error: extractErrorMessage(error),
            });
            this.handlePair(true);
            return;
          }

          this.concordiumWalletConnect?.disconnectAllSessions();

          this.setState({
            error: toError(error),
            isPairing: false,
            onboardingStatus: AccountOnboardStatus.ERROR,
            sessionTopic: null,
            stepId: StepId.ONBOARD,
            walletConnectUri: null,
          });
        },
      });
  };

  handleAddAccounts = () => {
    const { addAccountsAction, selectedAccounts, existingAccounts, editedNames, onAccountsAdded } =
      this.props;
    const { onboardingResult } = this.state;

    const { accounts, renamings } = prepareAccountsForAdding({
      selectedAccounts,
      editedNames,
      onboardingResult,
    });

    addAccountsAction({
      scannedAccounts: accounts,
      selectedIds: accounts.map(account => account.id),
      renamings,
      existingAccounts,
    });

    if (onAccountsAdded) {
      this.props.closeModal("MODAL_CONCORDIUM_ONBOARD_ACCOUNT");
      onAccountsAdded(accounts);
      return;
    }

    this.setState({
      stepId: StepId.FINISH,
    });
  };

  handleComplete = () => {
    const { closeModal } = this.props;

    closeModal("MODAL_CONCORDIUM_ONBOARD_ACCOUNT");
  };

  clearOnboardingSubscription = () => {
    if (!this.onboardingSubscription) return;
    this.onboardingSubscription.unsubscribe();
    this.onboardingSubscription = null;
  };

  handleCreateAccount = async () => {
    this.clearOnboardingSubscription();

    const { currency, device, selectedAccounts } = this.props;
    const creatableAccount = getCreatableAccount(selectedAccounts);

    if (!(await this.ensureBridgeReady())) return;
    invariant(this.concordiumBridge, "concordiumBridge is required");
    invariant(creatableAccount, "creatableAccount is required");
    invariant(device, "device is required");
    invariant(currency, "currency is required");

    const { sessionTopic } = this.state;
    if (!sessionTopic) {
      log("concordium-onboarding", "No session topic", { currency, creatableAccount });
      return;
    }

    let confirmationCode: string;
    try {
      confirmationCode = getConfirmationCode(sessionTopic);
    } catch (error) {
      this.setState({
        error: toError(error),
        isProcessing: false,
        onboardingStatus: AccountOnboardStatus.ERROR,
        sessionTopic: null,
        stepId: StepId.ONBOARD,
      });
      return;
    }

    this.setState({
      onboardingStatus: AccountOnboardStatus.PREPARE,
      isProcessing: true,
      error: null,
      confirmationCode,
      stepId: StepId.CREATE,
    });

    this.onboardingSubscription = this.concordiumBridge
      .onboardAccount(currency.id, device.deviceId, creatableAccount)
      .subscribe({
        next: data => {
          const stateUpdate = handleOnboardingProgress(data);
          if (stateUpdate) {
            this.setStateWithTimeout(stateUpdate);
          }
        },
        complete: this.clearOnboardingSubscription,
        error: (error: unknown) => {
          log("concordium-onboarding", "create account error", {
            error: extractErrorMessage(error),
          });

          this.setState({
            confirmationCode: null,
            error: toError(error),
            isProcessing: false,
            onboardingStatus: AccountOnboardStatus.ERROR,
            stepId: StepId.CREATE,
          });
        },
      });
  };

  render() {
    const { currency, device, editedNames, selectedAccounts, t, closeModal } = this.props;
    const {
      confirmationCode,
      error,
      isPairing,
      isProcessing,
      lastSeenDevice,
      onboardingResult,
      onboardingStatus,
      sessionTopic,
      stepId,
      walletConnectUri,
    } = this.state;

    invariant(currency, "currency is required");

    if (!device) {
      return <ConnectDeviceScreen lastSeenDevice={lastSeenDevice} />;
    }

    const importableAccounts = getImportableAccounts(selectedAccounts);
    const creatableAccount = getCreatableAccount(selectedAccounts);

    invariant(creatableAccount, "creatableAccount is required");

    const accountName = resolveCreatableAccountName(
      creatableAccount,
      currency,
      editedNames,
      importableAccounts.length,
    );

    const stepperProps: StepProps = {
      accountName,
      confirmationCode,
      creatableAccount,
      currency,
      device,
      editedNames,
      error,
      importableAccounts,
      isPairing,
      isProcessing,
      onAddAccounts: this.handleAddAccounts,
      onboardingResult,
      onboardingStatus,
      onCancel: () => closeModal("MODAL_CONCORDIUM_ONBOARD_ACCOUNT"),
      onComplete: this.handleComplete,
      onCreateAccount: this.handleCreateAccount,
      onPair: this.handlePair,
      onResendCreateAccount: this.handleCreateAccount,
      sessionTopic,
      t,
      transitionTo: this.transitionTo,
      walletConnectUri,
    };

    return (
      <Modal
        centered
        name="MODAL_CONCORDIUM_ONBOARD_ACCOUNT"
        preventBackdropClick={stepId !== StepId.FINISH}
        render={({ onClose }) => (
          <Stepper<StepId, StepProps>
            noScroll
            onClose={onClose}
            onStepChange={step => this.transitionTo(step.id)}
            stepId={stepId}
            steps={this.STEPS}
            title={<Trans i18nKey="families.concordium.addAccount.title" />}
            {...stepperProps}
          />
        )}
      />
    );
  }
}

export default compose<React.ComponentType<UserProps>>(
  connect(mapStateToProps, mapDispatchToProps),
  withTranslation(),
)(OnboardModal);
