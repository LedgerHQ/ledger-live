import React from "react";
import { DialogBody } from "@ledgerhq/lumen-ui-react";
import type { AmountScreenViewProps } from "../types";
import { AmountFooter } from "./AmountFooter";
import { AmountInputSection } from "./AmountInputSection";
import { QuickActionsRow } from "./QuickActionsRow";

export function AmountScreenView({
  amountValue,
  amountInputMaxDecimalLength,
  currencyText,
  currencyPosition,
  isInputDisabled,
  onAmountChange,
  onToggleInputMode,
  toggleLabel,
  isFiatModeAvailable,
  secondaryValue,
  feesRowLabel,
  feesRowValue,
  feesRowSecondaryValue,
  feesRowStrategyLabel,
  feeSelector,
  sponsoredNudge,
  sponsoredFee,
  feesPending,
  quickActions,
  showQuickActions,
  amountMessage,
  reviewLabel,
  reviewShowIcon,
  reviewDisabled,
  reviewLoading,
  sponsoredFeeError,
  sponsoredRentNotice,
  onReview,
  onGetFunds,
  onMessageLinkPress,
}: AmountScreenViewProps) {
  return (
    <>
      <DialogBody className="py-16 mb-16" data-testid="send-amount-step">
        <div className="flex min-h-0 flex-col gap-16">
          <div aria-hidden className="h-40 shrink" />
          <AmountInputSection
            amountValue={amountValue}
            amountInputMaxDecimalLength={amountInputMaxDecimalLength}
            currencyText={currencyText}
            currencyPosition={currencyPosition}
            isInputDisabled={isInputDisabled}
            onAmountChange={onAmountChange}
            onToggleInputMode={onToggleInputMode}
            toggleLabel={toggleLabel}
            isFiatModeAvailable={isFiatModeAvailable}
            secondaryValue={secondaryValue}
            amountMessage={amountMessage}
            onMessageLinkPress={onMessageLinkPress}
          />

          {showQuickActions ? <QuickActionsRow actions={quickActions} /> : null}
        </div>
      </DialogBody>

      <AmountFooter
        feesRowLabel={feesRowLabel}
        feesRowValue={feesRowValue}
        feesRowSecondaryValue={feesRowSecondaryValue}
        feesRowStrategyLabel={feesRowStrategyLabel}
        feeSelector={feeSelector}
        sponsoredNudge={sponsoredNudge}
        sponsoredFee={sponsoredFee}
        feesPending={feesPending}
        reviewLabel={reviewLabel}
        reviewShowIcon={reviewShowIcon}
        reviewDisabled={reviewDisabled}
        reviewLoading={reviewLoading}
        sponsoredFeeError={sponsoredFeeError}
        sponsoredRentNotice={sponsoredRentNotice}
        onReview={onReview}
        onGetFunds={onGetFunds}
      />
    </>
  );
}
