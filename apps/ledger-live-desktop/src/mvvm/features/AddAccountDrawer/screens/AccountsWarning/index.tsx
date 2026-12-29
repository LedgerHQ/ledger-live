import { Flex, Text } from "@ledgerhq/react-ui";
import React from "react";
import { TrackAddAccountScreen } from "../../analytics/TrackAddAccountScreen";
import { ADD_ACCOUNT_PAGE_NAME } from "../../analytics/addAccount.types";
import { WARNING_REASON, type WarningReason } from "../../domain";
import { ActionButtons, IconContainer } from "./components";
import { AccountsWarningProps } from "./types";
import { useWarningConfig } from "./useWarningConfig";
import { useSelector } from "LLD/hooks/redux";
import { modularDialogSourceSelector } from "~/renderer/reducers/modularDialog";

const AccountsWarning = ({
  warningReason,
  currency,
  emptyAccount,
  cannotAdd,
  navigateToEditAccountName,
  navigateToFundAccount,
  isAccountSelectionFlow,
}: AccountsWarningProps) => {
  const source = useSelector(modularDialogSourceSelector);
  const {
    emptyAccountWarning,
    noAssociatedAccountsWarning,
    noAccountsAddedWarning,
    noAccountsToAddWarning,
  } = useWarningConfig(
    currency,
    navigateToEditAccountName,
    navigateToFundAccount,
    isAccountSelectionFlow,
    emptyAccount,
    cannotAdd?.message,
  );

  const mapReasonToContent = {
    [WARNING_REASON.NO_ASSOCIATED_ACCOUNTS]: noAssociatedAccountsWarning,
    [WARNING_REASON.ALREADY_EMPTY_ACCOUNT]: emptyAccountWarning,
    [WARNING_REASON.NO_ACCOUNTS_ADDED]: noAccountsAddedWarning,
    [WARNING_REASON.NO_ACCOUNTS_TO_ADD]: noAccountsToAddWarning,
  } satisfies Record<WarningReason, unknown>;

  const warning = mapReasonToContent[warningReason];
  const trackedReason =
    warningReason === WARNING_REASON.NO_ACCOUNTS_TO_ADD ? cannotAdd?.reason : warningReason;

  return (
    <Flex flexDirection="column" height="100%" alignItems="center">
      {trackedReason ? (
        <TrackAddAccountScreen
          page={ADD_ACCOUNT_PAGE_NAME.CANT_ADD_NEW_ACCOUNT}
          source={source}
          reason={trackedReason}
        />
      ) : null}
      <Flex flexDirection="column" alignItems="center" flexShrink={0} width={420}>
        <IconContainer icon={warning.icon} />
        <Text
          fontSize={24}
          textAlign="center"
          fontWeight="semiBold"
          color="neutral.c100"
          data-testid="accounts-added-title"
          marginBottom={16}
        >
          {warning.title}
        </Text>
        <Text mb={32} textAlign="center" variant="body" fontSize={14} color="neutral.c70">
          {warning.description}
        </Text>
      </Flex>
      {warning.accountRow}
      <ActionButtons
        primaryAction={warning.primaryAction}
        secondaryAction={warning.secondaryAction}
      />
    </Flex>
  );
};

export default AccountsWarning;
