import React from "react";
import { ScrollView } from "react-native";
import { Banner, Box, Button, Divider } from "@ledgerhq/lumen-ui-rnative";
import { LedgerLogo } from "@ledgerhq/lumen-ui-rnative/symbols";
import { shortAddressPreview } from "@ledgerhq/live-common/account/helpers";
import { TrackScreen } from "@shared/analytics-react";
import CurrencyIcon from "~/components/CurrencyIcon";
import SafeAreaView from "~/components/SafeAreaView";
import { useTranslation } from "~/context/Locale";
import { ErrorBanner } from "../components/ErrorBanner";
import { FullTextBanner } from "../components/FullTextBanner";
import { IssuerLink } from "../components/IssuerLink";
import { DetailRow } from "../components/DetailRow";
import { AmountWithCounterValue } from "../components/AmountWithCounterValue";
import { LockedAmount } from "../components/LockedAmount";
import { ValueSkeleton } from "../components/ValueSkeleton";
import { RipplingSheet } from "../components/RipplingSheet";
import SignSheet from "./SignSheet";
import { useReviewViewModel } from "./useReviewViewModel";

export default function Review() {
  const { t } = useTranslation();
  const viewModel = useReviewViewModel();
  const { token, currency } = viewModel;

  const goToSwapButton = (
    <Button
      appearance="transparent"
      size="md"
      onPress={viewModel.onGoToSwap}
      testID="xrp-go-to-swap"
    >
      {t("xrp.addToken.errors.getXrp")}
    </Button>
  );

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} isFlex>
      <TrackScreen category="XrpAddTokenFlow" name="Review" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 16 }}>
        {viewModel.isNotEnoughBalance ? (
          <Banner
            appearance="error"
            title={t("xrp.addToken.errors.notEnoughBalance")}
            description={t("xrp.addToken.errors.notEnoughBalanceText", {
              amount: viewModel.notEnoughAmount,
            })}
            primaryAction={goToSwapButton}
            testID="xrp-not-enough-balance"
          />
        ) : null}
        {viewModel.notActivatedError ? (
          <ErrorBanner
            error={viewModel.notActivatedError}
            primaryAction={goToSwapButton}
            testID="xrp-not-activated"
          />
        ) : null}
        {viewModel.errors.map(error => (
          <ErrorBanner key={error.name} error={error} />
        ))}
        <Box lx={{ gap: "s16" }}>
          <DetailRow
            label={t("xrp.addToken.steps.review.tokenType")}
            info={t("xrp.manageAssets.tokenTypeInfo")}
            testID="xrp-review-token-type"
          >
            {t(
              viewModel.isIou
                ? "xrp.addToken.steps.review.tokenTypeIou"
                : "xrp.addToken.steps.review.tokenTypeMpt",
            )}
          </DetailRow>
          <DetailRow
            label={t("xrp.addToken.steps.review.account")}
            accessory={<CurrencyIcon currency={currency} size={16} squared />}
          >
            {shortAddressPreview(viewModel.accountAddress)}
          </DetailRow>
          <DetailRow
            label={t("xrp.addToken.steps.review.asset")}
            accessory={<CurrencyIcon currency={token} size={16} hideNetwork />}
          >
            <IssuerLink
              label={token.ticker}
              explorerUrl={viewModel.explorerUrl}
              appearance="base"
              hasIcon={false}
              testID="xrp-review-issuer-link"
            />
          </DetailRow>
        </Box>
        <Divider lx={{ marginVertical: "s16" }} />
        <Box lx={{ gap: "s16" }}>
          <DetailRow
            label={t("xrp.manageAssets.transferFee")}
            info={t("xrp.manageAssets.transferFeeInfo")}
            testID="xrp-review-transfer-fee"
          >
            {viewModel.transferFeeText ?? (
              <ValueSkeleton testID="xrp-review-transfer-fee-loading" />
            )}
          </DetailRow>
          <DetailRow
            label={t("xrp.addToken.steps.review.networkFee")}
            testID="xrp-review-network-fee"
          >
            <AmountWithCounterValue
              currency={currency}
              value={viewModel.estimatedFees}
              typography="body2"
            />
          </DetailRow>
          <DetailRow
            label={t("xrp.manageAssets.lockedAmount")}
            info={t("xrp.addToken.steps.review.lockedAmountInfo")}
            testID="xrp-review-locked-amount"
          >
            <LockedAmount
              currency={currency}
              typography="body2"
              loadingTestID="xrp-review-locked-amount-loading"
            />
          </DetailRow>
        </Box>
        {viewModel.isIou ? (
          <>
            <Divider lx={{ marginVertical: "s16" }} />
            <Box lx={{ gap: "s16" }}>
              <DetailRow
                label={t("xrp.tokenSettings.balanceLimit")}
                info={t("xrp.tokenSettings.balanceLimitInfo")}
                onPress={viewModel.onEditLimit}
                testID="xrp-review-limit"
              >
                {viewModel.limitText}
              </DetailRow>
              <DetailRow
                label={t("xrp.rippling.label")}
                info={t("xrp.manageAssets.ripplingInfo")}
                onPress={viewModel.onOpenRipplingSheet}
                testID="xrp-review-rippling"
              >
                {t(viewModel.isRippling ? "xrp.rippling.activated" : "xrp.rippling.deactivated")}
              </DetailRow>
            </Box>
          </>
        ) : null}
        {viewModel.isRippling ? (
          <FullTextBanner
            appearance="warning"
            description={t("xrp.rippling.warning")}
            testID="xrp-rippling-warning"
          />
        ) : null}
        {viewModel.warnings.map(warning => (
          <ErrorBanner key={warning.name} error={warning} appearance="warning" />
        ))}
      </ScrollView>
      <Box lx={{ padding: "s16" }}>
        <Button
          appearance="base"
          size="lg"
          icon={LedgerLogo}
          isFull
          disabled={viewModel.isContinueDisabled}
          loading={viewModel.isContinueLoading}
          onPress={viewModel.onContinue}
          testID="xrp-review-continue"
        >
          {t("common.continue")}
        </Button>
      </Box>
      <SignSheet flow={viewModel.signAndBroadcast} accountId={viewModel.accountId} />
      <RipplingSheet
        isOpen={viewModel.isRipplingSheetOpen}
        isRippling={viewModel.isRippling}
        onSelect={viewModel.onChangeRippling}
        onClose={viewModel.onCloseRipplingSheet}
      />
    </SafeAreaView>
  );
}
