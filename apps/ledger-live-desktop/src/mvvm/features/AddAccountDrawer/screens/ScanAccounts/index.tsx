import { Box, Flex, Text } from "@ledgerhq/react-ui";
import { Account } from "@ledgerhq/types-live";
import { LoadingOverlay } from "LLD/components/LoadingOverlay";
import { default as React, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "LLD/hooks/redux";
import ErrorDisplay from "~/renderer/components/ErrorDisplay";
import { themeSelector } from "~/renderer/actions/general";
import { ADD_ACCOUNT_FLOW_NAME, ADD_ACCOUNT_PAGE_NAME } from "../../analytics/addAccount.types";
import { TrackAddAccountScreen } from "../../analytics/TrackAddAccountScreen";
import { ScrollContainer } from "../../components/ScrollContainer";
import { FormattedAccountItem } from "../../components/FormattedAccountItem";
import { CreatableAccountsList } from "./components/CreatableAccountsList";
import { Footer, type FooterProps } from "./components/Footer";
import { ImportableAccountsList } from "./components/ImportableAccountsList";
import { useFormatAccount } from "./useFormatAccount";
import { useScanAccounts, type UseScanAccountsProps } from "./useScanAccounts";
import { modularDialogSourceSelector } from "~/renderer/reducers/modularDialog";

interface Props extends UseScanAccountsProps {
  analyticsPropertyFlow?: string;
  deferAccountAddition?: boolean;
  onRetry?: () => void;
  FooterComponent?: React.ComponentType<FooterProps>;
}

const ScanAccounts = ({
  currency,
  device,
  attempt,
  isToken,
  inline,
  deferAccountAddition,
  onComplete,
  onError,
  navigateToWarningScreen,
  onRetry,
  FooterComponent = Footer,
}: Props) => {
  const source = useSelector(modularDialogSourceSelector);
  const currentTheme = useSelector(themeSelector);
  const { t } = useTranslation();

  const {
    creatableAccounts,
    error,
    isRegionRestricted,
    handleConfirm,
    handleDeselectAll,
    handleSelectAll,
    handleToggle,
    importableAccounts,
    newAccountSchemes,
    scanning,
    selectedIds,
    showAllCreatedAccounts,
    stopSubscription,
    toggleShowAllCreatedAccounts,
  } = useScanAccounts({
    currency,
    device,
    attempt,
    isToken,
    inline,
    deferAccountAddition,
    navigateToWarningScreen,
    onComplete,
    onError,
  });

  const formatAccount = useFormatAccount(currency);

  const renderAccount = useCallback(
    (account: Account) => {
      const accountFormatted = formatAccount(account);
      return (
        <Box mb={16} key={account.id}>
          <FormattedAccountItem
            account={accountFormatted}
            checked={selectedIds.includes(accountFormatted.id)}
            onClick={() => handleToggle(accountFormatted.id)}
            trailing="checkbox"
          />
        </Box>
      );
    },
    [formatAccount, handleToggle, selectedIds],
  );

  if (isRegionRestricted) return null;

  if (error) {
    return <ErrorDisplay error={error} withExportLogs onRetry={onRetry} />;
  }

  return (
    <>
      <TrackAddAccountScreen
        page={ADD_ACCOUNT_PAGE_NAME.LOOKING_FOR_ACCOUNTS}
        source={source}
        flow={ADD_ACCOUNT_FLOW_NAME}
      />
      {scanning ? <LoadingOverlay theme={currentTheme} /> : null}
      <Flex marginBottom={24}>
        <Text
          color="neutral.c100"
          data-testid="scan-accounts-title"
          flex={1}
          fontSize={24}
          lineHeight="32.4px"
          textAlign="left"
          width="100%"
        >
          {scanning
            ? t("modularAssetDrawer.scanAccounts.title")
            : t("modularAssetDrawer.addAccounts.title")}
        </Text>
      </Flex>

      <ScrollContainer>
        {importableAccounts.length > 0 ? (
          <ImportableAccountsList
            handleDeselectAll={handleDeselectAll}
            handleSelectAll={handleSelectAll}
            importableAccounts={importableAccounts}
            renderAccount={renderAccount}
            selectedIds={selectedIds}
            scanning={scanning}
          />
        ) : null}
        {!scanning && creatableAccounts.length > 0 ? (
          <>
            <TrackAddAccountScreen
              page={ADD_ACCOUNT_PAGE_NAME.SELECT_ACCOUNT_TO_ADD}
              source={source}
              flow={ADD_ACCOUNT_FLOW_NAME}
            />
            <CreatableAccountsList
              creatableAccounts={creatableAccounts}
              currency={currency}
              newAccountSchemes={newAccountSchemes}
              renderAccount={renderAccount}
              showAllCreatedAccounts={showAllCreatedAccounts}
              toggleShowAllCreatedAccounts={toggleShowAllCreatedAccounts}
            />
          </>
        ) : null}
      </ScrollContainer>
      <FooterComponent
        handleConfirm={handleConfirm}
        importableAccounts={importableAccounts}
        scanning={scanning}
        selectedIds={selectedIds}
        stopSubscription={stopSubscription}
      />
    </>
  );
};

export default ScanAccounts;
