import React from "react";
import { BottomSheetScrollView, Box } from "@ledgerhq/lumen-ui-rnative";
import type { SwapTransactionStatusOrigin } from "@ledgerhq/live-common/exchange/swapTransactionStatus/index";
import type { SwapTransactionStatusViewModel } from "../hooks/useSwapTransactionStatusViewModel";
import { DetailsSection } from "./Details/DetailsSection";
import { EarnBanner } from "./EarnBanner/EarnBanner";
import { FooterSection } from "./Footer/FooterSection";
import { StatusSection } from "./Status/StatusSection";
import { TransactionHeader } from "./TransactionHeader";

type SwapTransactionStatusViewProps = Readonly<
  SwapTransactionStatusViewModel & {
    origin?: SwapTransactionStatusOrigin;
    onClose: () => void;
  }
>;

export function SwapTransactionStatusView({
  sendCurrency,
  receiveCurrency,
  createdAt,
  locale,
  sendStatus,
  receiveStatus,
  sentAmount,
  receivedAmount,
  showReceivedAmountEstimated,
  feesAmount,
  receiveAccountName,
  receiveAccountCurrency,
  provider,
  providerData,
  swapId,
  explorerUrl,
  isStatusSectionLoading,
  isFooterLoading,
  title,
  statusNotice,
  origin,
  onClose,
}: SwapTransactionStatusViewProps) {
  return (
    <BottomSheetScrollView
      testID="swap-transaction-status-scroll-view"
      showsVerticalScrollIndicator={false}
    >
      <Box lx={{ gap: "s24", paddingBottom: "s24" }}>
        <TransactionHeader
          sendCurrency={sendCurrency}
          receiveCurrency={receiveCurrency}
          createdAt={createdAt}
          locale={locale}
          origin={origin}
          title={title}
        />

        <StatusSection
          sendCurrency={sendCurrency}
          receiveCurrency={receiveCurrency}
          sendStatus={sendStatus}
          receiveStatus={receiveStatus}
          sentAmount={sentAmount}
          receivedAmount={receivedAmount}
          showReceivedAmountEstimated={showReceivedAmountEstimated}
          notice={statusNotice}
          isLoading={isStatusSectionLoading}
        />

        <EarnBanner
          sendCurrency={sendCurrency}
          receiveCurrency={receiveCurrency}
          provider={provider}
        />

        <DetailsSection
          feesAmount={feesAmount}
          receiveAccountName={receiveAccountName}
          receiveAccountCurrency={receiveAccountCurrency}
          provider={provider}
          providerData={providerData}
          swapId={swapId}
        />

        <FooterSection
          explorerUrl={explorerUrl}
          isLoading={isFooterLoading}
          origin={origin}
          onReturn={onClose}
        />
      </Box>
    </BottomSheetScrollView>
  );
}
