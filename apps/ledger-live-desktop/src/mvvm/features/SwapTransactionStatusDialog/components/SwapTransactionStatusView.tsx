import React from "react";
import type { SwapTransactionStatusViewModel } from "../hooks/useSwapTransactionStatusViewModel";
import type { SwapTransactionStatusOrigin } from "@ledgerhq/live-common/exchange/swapTransactionStatus/index";
import { TransactionHeader } from "./TransactionHeader";
import { StatusSection } from "./Status/StatusSection";
import { EarnBanner } from "./EarnBanner/EarnBanner";
import { DetailsSection } from "./Details/DetailsSection";
import { FooterSection } from "./Footer/FooterSection";
import type { FooterReturnAction } from "./Footer/FooterSection";

type SwapTransactionStatusViewProps = Readonly<
  SwapTransactionStatusViewModel & {
    origin?: SwapTransactionStatusOrigin;
    returnAction?: FooterReturnAction;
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
  returnAction,
}: SwapTransactionStatusViewProps) {
  return (
    <>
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
        returnAction={returnAction}
      />
    </>
  );
}
