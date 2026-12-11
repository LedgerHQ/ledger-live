import { TrackScreen } from "@shared/analytics-react";
import React from "react";
import QueuedDrawer from "~/components/QueuedDrawer";
import { Box, Flex } from "@ledgerhq/native-ui";
import { Account, TokenAccount } from "@ledgerhq/types-live";

import useAccountQuickActionDrawerViewModel from "./useAccountQuickActionDrawerViewModel";
import TransferButton from "~/components/TransferButton";
import { CryptoOrTokenCurrency } from "@domain/entity-currency";
import CustomHeader from "./CustomHeader";
import { useTheme } from "styled-components/native";
import useAnalytics from "LLM/hooks/useAnalytics";
import { AnalyticContexts } from "LLM/hooks/useAnalytics/enums";
import type { AddAccountFlowKind } from "~/analytics/addAccountFlow";

type AccountListDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  account: Account | TokenAccount;
  currency: CryptoOrTokenCurrency;
  sourceScreenName?: string;
  addAccountFlow?: AddAccountFlowKind;
};

const AccountQuickActionsDrawer = ({
  isOpen,
  onClose,
  account,
  currency,
  sourceScreenName,
  addAccountFlow,
}: AccountListDrawerProps) => {
  const { actions } = useAccountQuickActionDrawerViewModel({
    account,
    currency,
  });
  const { colors, space } = useTheme();
  const { analyticsMetadata } = useAnalytics(
    AnalyticContexts.AddAccounts,
    sourceScreenName,
    addAccountFlow,
  );
  const pageTrackingEvent = analyticsMetadata.AddFunds?.onQuickActionOpen;

  return (
    <>
      {isOpen && (
        <TrackScreen name={pageTrackingEvent?.eventName} {...pageTrackingEvent?.payload} />
      )}
      <QueuedDrawer
        isRequestingToBeOpened={isOpen}
        onClose={onClose}
        CustomHeader={() => (
          <CustomHeader
            account={account}
            onClose={onClose}
            backgroundColor={colors.neutral.c30}
            iconColor={colors.neutral.c100}
          />
        )}
      >
        <Flex width="100%" rowGap={space[8]} pb={space[8]}>
          {actions.map(button => (
            <Box key={button?.title}>
              <TransferButton {...button} testID={button?.testID} />
            </Box>
          ))}
        </Flex>
      </QueuedDrawer>
    </>
  );
};

export default AccountQuickActionsDrawer;
