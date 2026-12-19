import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { Flex, Text } from "@ledgerhq/react-ui/index";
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
import {
  MODULAR_DRAWER_ADD_ACCOUNT_STEP,
  ModularDrawerAddAccountStep,
  WARNING_REASON,
} from "./domain";
import AccountsAdded from "./screens/AccountsAdded";
import AccountsWarning from "./screens/AccountsWarning";
import ConnectYourDevice from "./screens/ConnectYourDevice";
import EditAccountName from "./screens/EditAccountName";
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
import AddAccountOnExecutor from "./screens/AddAccountOnExecutor";
import { LEGACY_ADD_ACCOUNT_FLOW, NEW_ADD_ACCOUNT_FLOW } from "~/renderer/analytics/addAccountFlow";

export const ANALYTICS_PROPERTY_FLOW = "Modular Add Account Flow";

export type ModularDrawerAddAccountFlowManagerProps = {
  currency: CryptoOrTokenCurrency;
  onAccountSelected?: (account: Account | TokenAccount, parentAccount?: Account) => void;
  onError?: (error: Error) => void;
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
};

const AddAccountSteps = ({
  currency,
  cryptoCurrency,
  onExecutor,
  onAccountSelected,
  onError,
}: AddAccountStepsProps) => {
  const { t } = useTranslation();

  const [connectAppResult, setConnectAppResult] = useState<AppResult>();
  const [selectedAccounts, setSelectedAccounts] = useState<Account[]>([]);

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

  const dispatch = useDispatch();

  const renderStepContent = (step: ModularDrawerAddAccountStep) => {
    switch (step) {
      case MODULAR_DRAWER_ADD_ACCOUNT_STEP.CONNECT_YOUR_DEVICE:
        if (onExecutor) {
          return (
            <div
              className="flex h-full w-full flex-1 flex-col overflow-y-auto px-8 [scrollbar-width:none]"
              data-test-id="content"
            >
              <AddAccountOnExecutor
                currency={cryptoCurrency}
                isToken={currency.type === "TokenCurrency"}
                inline={isAccountSelectionFlow}
                onComplete={accounts => {
                  setSelectedAccounts(accounts);
                  navigateToAccountsAdded();
                }}
                onAlreadyEmpty={account =>
                  navigateToWarningScreen(WARNING_REASON.ALREADY_EMPTY_ACCOUNT, account)
                }
                onError={onError}
              />
            </div>
          );
        }
        return (
          <StepContainer paddingX="8px" data-test-id="content">
            <ConnectYourDevice
              currency={cryptoCurrency}
              onConnect={handleConnect}
              onError={onError}
              analyticsPropertyFlow={ANALYTICS_PROPERTY_FLOW}
            />
          </StepContainer>
        );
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
              onComplete={accounts => {
                setSelectedAccounts(accounts);
                navigateToAccountsAdded();
              }}
              analyticsPropertyFlow={ANALYTICS_PROPERTY_FLOW}
              navigateToWarningScreen={navigateToWarningScreen}
              onError={onError}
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
  onError,
}: ModularDrawerAddAccountFlowManagerProps) => {
  const cryptoCurrency =
    currency.type === "CryptoCurrency"
      ? currency
      : getCryptoCurrencyById(currency.parentCurrencyId);
  const specific = useLLDCoinFamily(cryptoCurrency.family);
  const CustomModularDrawerAddAccountFlowManager = specific?.ModularDrawerAddAccountFlowManager;
  const onExecutor = useIsAddAccountOnExecutor(cryptoCurrency, specific?.legacyAddAccountOnly);

  if (CustomModularDrawerAddAccountFlowManager) {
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
        onError={onError}
      />
    </AddAccountFlowKindProvider>
  );
};

export default ModularDrawerAddAccountFlowManager;
