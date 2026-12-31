import React from "react";
import { ScrollView } from "react-native";
import { Banner, Box, Button, Skeleton, Text } from "@ledgerhq/lumen-ui-rnative";
import { LedgerLogo } from "@ledgerhq/lumen-ui-rnative/symbols";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { useTranslation } from "~/context/Locale";
import { DetailRow } from "~/families/xrp/components/DetailRow";
import { ErrorBanner } from "~/families/xrp/components/ErrorBanner";
import { VOTE_DELEGATION_CATEGORY, VOTE_DELEGATION_TRACKING } from "./analytics";
import { useReviewViewModel } from "./useReviewViewModel";

export default function Review() {
  const { t } = useTranslation();
  const viewModel = useReviewViewModel();
  const feeFallback = viewModel.isLoading ? <Skeleton lx={{ height: "s16", width: "s64" }} /> : "–";

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} isFlex>
      <TrackScreen
        category={VOTE_DELEGATION_CATEGORY}
        name="Review"
        {...VOTE_DELEGATION_TRACKING}
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        {viewModel.hasAccountChanged ? (
          <Banner
            appearance="info"
            title={t("cardano.voteDelegation.flow.review.accountChanged")}
          />
        ) : null}
        {viewModel.errors.map(error => (
          <ErrorBanner key={error.name} error={error} testID="cardano-vote-review-error" />
        ))}
        {viewModel.warnings.map(warning => (
          <ErrorBanner
            key={warning.name}
            error={warning}
            appearance="warning"
            testID="cardano-vote-review-warning"
          />
        ))}
        <DetailRow label={t("cardano.voteDelegation.flow.review.account")}>
          {viewModel.accountName}
        </DetailRow>
        <DetailRow
          label={t("cardano.voteDelegation.flow.review.voteDelegation")}
          testID="cardano-vote-review-target"
        >
          {viewModel.targetName}
        </DetailRow>
        {viewModel.dRepId ? (
          <Box lx={{ gap: "s4" }}>
            <Text typography="body2" lx={{ color: "muted" }}>
              {t("cardano.voteDelegation.flow.review.dRepId")}
            </Text>
            <Text typography="body2" lx={{ color: "base" }} testID="cardano-vote-review-drep-id">
              {viewModel.dRepId}
            </Text>
          </Box>
        ) : null}
        <DetailRow
          label={t("cardano.voteDelegation.flow.review.networkFee")}
          testID="cardano-vote-review-fee"
        >
          {viewModel.fee ?? feeFallback}
        </DetailRow>
        {viewModel.deposit ? (
          <DetailRow
            label={t("cardano.voteDelegation.flow.review.deposit")}
            info={t("cardano.voteDelegation.flow.review.depositInfo")}
            testID="cardano-vote-review-deposit"
          >
            {viewModel.deposit}
          </DetailRow>
        ) : null}
      </ScrollView>
      <Box lx={{ padding: "s16" }}>
        <Button
          appearance="base"
          size="lg"
          icon={LedgerLogo}
          isFull
          disabled={!viewModel.canContinue}
          loading={viewModel.isLoading}
          onPress={viewModel.onContinue}
          testID="cardano-vote-review-continue"
        >
          {t("common.continue")}
        </Button>
      </Box>
    </SafeAreaView>
  );
}
