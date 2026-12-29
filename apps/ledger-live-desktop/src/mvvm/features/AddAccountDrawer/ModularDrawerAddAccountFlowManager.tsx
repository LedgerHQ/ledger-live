import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { Flex, Text } from "@ledgerhq/react-ui/index";
import { Spinner } from "@ledgerhq/lumen-ui-react";
import { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { Account, TokenAccount } from "@ledgerhq/types-live";
import { AnimatePresence } from "framer-motion";
import React, { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { MODULAR_DIALOG_PAGE_NAME } from "LLD/features/ModularDialog/analytics/modularDialog.types";
import AnimatedScreenWrapper from "./components/AnimatedScreenWrapper";
import { BackButtonArrow } from "./components/BackButton";
import { AccountSelection } from "./screens/AccountSelection";
import HeaderGradient from "./components/HeaderGradient";
import type { CannotAddReason } from "@features/flow-account-add";
import type { CannotAdd } from "./screens/AccountsWarning/types";
import {
  MODULAR_DRAWER_ADD_ACCOUNT_STEP,
  ModularDrawerAddAccountStep,
  WARNING_REASON,
  type AddAccountFamilyFlow,
} from "./domain";
import AccountsAdded from "./screens/AccountsAdded";
import AccountsWarning from "./screens/AccountsWarning";
import ConnectYourDevice from "./screens/ConnectYourDevice";
import EditAccountName from "./screens/EditAccountName";
import ExecutorConnectStep from "./screens/ExecutorConnectStep";
import FundAccount from "./screens/FundAccount";
import ScanAccounts from "./screens/ScanAccounts";
import { useAddAccountFlowNavigation } from "./useAddAccountFlowNavigation";
import { useScanAttempt } from "./hooks/useScanAttempt";
import { useDispatch } from "LLD/hooks/redux";
import { setFlowValue } from "~/renderer/reducers/modularDialog";
import { useLLDCoinFamily } from "~/renderer/families";
import { ADD_ACCOUNT_FLOW_NAME } from "./analytics/addAccount.types";
import { AddAccountFlowKindProvider } from "./analytics/AddAccountFlowKind";
import { useIsAddAccountOnExecutor } from "./hooks/useIsAddAccountOnExecutor";
import { useAddAccountRegionGate } from "./hooks/useAddAccountRegionGate";
import { LEGACY_ADD_ACCOUNT_FLOW, NEW_ADD_ACCOUNT_FLOW } from "~/renderer/analytics/addAccountFlow";

export const ANALYTICS_PROPERTY_FLOW = "Modular Add Account Flow";

export type ModularDrawerAddAccountFlowManagerProps = {
  currency: CryptoOrTokenCurrency;
  onAccountSelected?: (account: Account | TokenAccount, parentAccount?: Account) => void;
};

export const Title = styled(Text)`
  font-size: 24px;
  font-weight: 600;
  color: var(--palette-text-shade100);
  padding-left: 8px;
  padding-right: 8px;
  padding-bottom: 16px;
`;

const StepContainer = styled(Flex)`
  flex: 1;
  flex-direction: column;
  height: 100%;
  width: 100%;
`;

type AddAccountStepsProps = ModularDrawerAddAccountFlowManagerProps & {
  cryptoCurrency: CryptoCurrency;
  onExecutor: boolean;
  addAccountFlow?: AddAccountFamilyFlow;
};

const AddAccountSteps = ({
  currency,
  cryptoCurrency,
  onExecutor,
  onAccountSelected,
  addAccountFlow,
}: AddAccountStepsProps) => {
  const { t } = useTranslation();

  const [connectAppResult, setConnectAppResult] = useState<AppResult>();
  const [selectedAccounts, setSelectedAccounts] = useState<Account[]>([]);
  const [introAccepted, setIntroAccepted] = useState(false);
  const [cannotAdd, setCannotAdd] = useState<CannotAdd>();

  const {
    currentStep,
    navigationDirection,
    warningReason,
    emptyAccount,
    accountToEdit,
    accountToFund,
    navigateBack,
    navigateToWarningScreen,
    navigateToEditAccountName,
    navigateToFundAccount,
    navigateToSelectAccount,
    navigateToScanAccounts,
    navigateToAccountsAdded,
    navigateToConnectDevice,
  } = useAddAccountFlowNavigation({
    selectedAccounts,
    onAccountSelected,
    originalCurrency: currency,
  });

  const { scanAttempt, retryScan } = useScanAttempt(navigateToConnectDevice);

  const isAccountSelectionFlow = !!onAccountSelected;

  const handleConnect = useCallback(
    (result: AppResult) => {
      setConnectAppResult(result);
      navigateToScanAccounts();
    },
    [navigateToScanAccounts],
  );

  const handleAccountsSelected = useCallback(
    (accounts: Account[]) => {
      setSelectedAccounts(accounts);
      navigateToAccountsAdded();
    },
    [navigateToAccountsAdded],
  );

  const handleCannotAdd = useCallback(
    (message: string, reason?: CannotAddReason) => {
      setCannotAdd({ message, reason });
      navigateToWarningScreen(WARNING_REASON.NO_ACCOUNTS_TO_ADD);
    },
    [navigateToWarningScreen],
  );

  const dispatch = useDispatch();

  const renderConnectStep = () => {
    if (onExecutor) {
      return (
        <ExecutorConnectStep
          currency={cryptoCurrency}
          isToken={currency.type === "TokenCurrency"}
          inline={isAccountSelectionFlow}
          addAccountFlow={addAccountFlow}
          introAccepted={introAccepted}
          onIntroAccepted={() => setIntroAccepted(true)}
          onComplete={handleAccountsSelected}
          onAlreadyEmpty={account =>
            navigateToWarningScreen(WARNING_REASON.ALREADY_EMPTY_ACCOUNT, account)
          }
          onCannotAdd={handleCannotAdd}
          onOnboarded={isAccountSelectionFlow ? handleAccountsSelected : undefined}
        />
      );
    }
    return (
      <StepContainer paddingX="8px" data-test-id="content">
        <ConnectYourDevice
          currency={cryptoCurrency}
          onConnect={handleConnect}
          analyticsPropertyFlow={ANALYTICS_PROPERTY_FLOW}
        />
      </StepContainer>
    );
  };

  const renderStepContent = (step: ModularDrawerAddAccountStep) => {
    switch (step) {
      case MODULAR_DRAWER_ADD_ACCOUNT_STEP.CONNECT_YOUR_DEVICE:
        return renderConnectStep();
      case MODULAR_DRAWER_ADD_ACCOUNT_STEP.SCAN_ACCOUNTS:
        if (!connectAppResult) {
          throw new Error("Missing 'connectAppResult'");
        }
        return (
          <StepContainer paddingX="8px" data-test-id="content">
            <ScanAccounts
              currency={cryptoCurrency}
              device={connectAppResult.device}
              attempt={scanAttempt}
              isToken={currency.type === "TokenCurrency"}
              inline={isAccountSelectionFlow}
              onRetry={retryScan}
              onComplete={handleAccountsSelected}
              analyticsPropertyFlow={ANALYTICS_PROPERTY_FLOW}
              navigateToWarningScreen={navigateToWarningScreen}
            />
          </StepContainer>
        );
      case MODULAR_DRAWER_ADD_ACCOUNT_STEP.ACCOUNTS_ADDED:
        return (
          <StepContainer paddingX="8px" data-test-id="content">
            <AccountsAdded
              accounts={selectedAccounts}
              navigateToEditAccountName={navigateToEditAccountName}
              navigateToFundAccount={navigateToFundAccount}
              navigateToSelectAccount={navigateToSelectAccount}
              isAccountSelectionFlow={isAccountSelectionFlow}
            />
          </StepContainer>
        );
      case MODULAR_DRAWER_ADD_ACCOUNT_STEP.ACCOUNTS_WARNING:
        if (!warningReason) {
          throw new Error("Missing 'warningReason'");
        }
        return (
          <StepContainer paddingX="8px" data-test-id="content">
            <AccountsWarning
              warningReason={warningReason}
              currency={cryptoCurrency}
              emptyAccount={emptyAccount}
              cannotAdd={cannotAdd}
              navigateToEditAccountName={navigateToEditAccountName}
              navigateToFundAccount={navigateToFundAccount}
              isAccountSelectionFlow={isAccountSelectionFlow}
            />
          </StepContainer>
        );
      case MODULAR_DRAWER_ADD_ACCOUNT_STEP.EDIT_ACCOUNT_NAME:
        if (!accountToEdit) {
          throw new Error("Missing 'accountToEdit'");
        }
        return (
          <StepContainer paddingX="8px" data-test-id="content">
            <EditAccountName account={accountToEdit} navigateBack={navigateBack} />
          </StepContainer>
        );
      case MODULAR_DRAWER_ADD_ACCOUNT_STEP.FUND_ACCOUNT:
        if (!accountToFund) {
          throw new Error("Missing 'accountToFund'");
        }
        return (
          <StepContainer paddingX="8px" data-test-id="content">
            <FundAccount account={accountToFund} currency={cryptoCurrency} />
          </StepContainer>
        );
      case MODULAR_DRAWER_ADD_ACCOUNT_STEP.SELECT_ACCOUNT:
        dispatch(setFlowValue(ADD_ACCOUNT_FLOW_NAME));
        return (
          <StepContainer data-test-id="content">
            <Title>
              {onAccountSelected
                ? t("modularAssetDrawer.addAccounts.addAccountSelectionPtxFlow")
                : t("modularAssetDrawer.addAccounts.addAccountSelection")}
            </Title>
            <AccountSelection
              asset={cryptoCurrency}
              overridePageName={MODULAR_DIALOG_PAGE_NAME.FUND_ACCOUNT_LIST}
              onAccountSelected={accountToFund => navigateToFundAccount(accountToFund as Account)}
              hideAddAccountButton
            />
          </StepContainer>
        );
      default:
        return null;
    }
  };

  return (
    <AnimatePresence
      initial={false}
      custom={navigationDirection}
      mode="sync"
      data-test-id="add-account-animated"
    >
      <HeaderGradient
        currentStep={currentStep}
        warningReason={warningReason}
        data-test-id="header-gradient"
      />
      {navigateBack && <BackButtonArrow onBackClick={navigateBack} />}
      <AnimatedScreenWrapper
        key={currentStep}
        screenKey={currentStep}
        direction={navigationDirection}
      >
        {renderStepContent(currentStep)}
      </AnimatedScreenWrapper>
    </AnimatePresence>
  );
};

const ModularDrawerAddAccountFlowManager = ({
  currency,
  onAccountSelected,
}: ModularDrawerAddAccountFlowManagerProps) => {
  const cryptoCurrency =
    currency.type === "CryptoCurrency"
      ? currency
      : getCryptoCurrencyById(currency.parentCurrencyId);
  const specific = useLLDCoinFamily(cryptoCurrency.family);
  const CustomModularDrawerAddAccountFlowManager = specific?.ModularDrawerAddAccountFlowManager;
  const onExecutor = useIsAddAccountOnExecutor(cryptoCurrency, specific?.legacyAddAccountOnly);
  const addAccountFlow = specific?.addAccountFlow;
  const regionGate = useAddAccountRegionGate(cryptoCurrency);

  if (regionGate === "checking") {
    return (
      <div
        className="flex h-full flex-1 items-center justify-center"
        data-testid="add-account-region-check"
      >
        <Spinner size={32} />
      </div>
    );
  }
  if (regionGate === "restricted") return null;

  // A family with its own flow keeps it on the legacy path; on the executor, its slot runs the generic flow instead.
  if (CustomModularDrawerAddAccountFlowManager && !(onExecutor && addAccountFlow)) {
    return (
      <CustomModularDrawerAddAccountFlowManager
        currency={currency}
        onAccountSelected={onAccountSelected}
      />
    );
  }

  return (
    <AddAccountFlowKindProvider value={onExecutor ? NEW_ADD_ACCOUNT_FLOW : LEGACY_ADD_ACCOUNT_FLOW}>
      <AddAccountSteps
        currency={currency}
        cryptoCurrency={cryptoCurrency}
        onExecutor={onExecutor}
        onAccountSelected={onAccountSelected}
        addAccountFlow={addAccountFlow}
      />
    </AddAccountFlowKindProvider>
  );
};

export default ModularDrawerAddAccountFlowManager;
