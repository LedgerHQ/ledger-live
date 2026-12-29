import React from "react";
import { ScrollView } from "react-native";
import { Box, Button, Skeleton, Text } from "@ledgerhq/lumen-ui-rnative";
import type { UndelegationPreparation } from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { useTranslation } from "~/context/Locale";
import NotEnoughFundFeesAlert from "~/families/shared/StakingErrors/NotEnoughFundFeesAlert";
import { DetailRow } from "~/families/xrp/components/DetailRow";
import { ErrorBanner } from "~/families/xrp/components/ErrorBanner";
import { FullTextBanner } from "~/families/xrp/components/FullTextBanner";
import { COPY, getScreenTrackingProperties, getTrackingCategory } from "./deregistration";
import type { FlowKind } from "./types";
import { usePrepareSummaryViewModel } from "./usePrepareSummaryViewModel";

type Props = Readonly<{
  account: CardanoAccount;
  preparation: UndelegationPreparation;
  kind: FlowKind;
}>;

export default function PrepareSummary({ account, preparation, kind }: Props) {
  const { t } = useTranslation();
  const { prepareKey } = COPY[kind];
  const viewModel = usePrepareSummaryViewModel(account, preparation, kind);
  const feeFallback = viewModel.isLoading ? <Skeleton lx={{ height: "s16", width: "s64" }} /> : "–";

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} isFlex>
      <TrackScreen
        category={getTrackingCategory(kind, true)}
        name="Summary"
        {...getScreenTrackingProperties(kind)}
      />
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16 }}
        testID="cardano-prepare-undelegation"
      >
        <Text typography="body1" lx={{ color: "base" }}>
          {t(`${prepareKey}.reason`)}
        </Text>
        <Text typography="body1" lx={{ color: "base" }}>
          {t(`${prepareKey}.transaction`)}
        </Text>
        <DetailRow
          label={t("cardano.delegation.networkFees")}
          testID="cardano-prepare-undelegation-fee"
        >
          {viewModel.fee ?? feeFallback}
        </DetailRow>
        {viewModel.isPending ? (
          <FullTextBanner
            appearance="info"
            title={t("cardano.undelegation.prepare.pending.title")}
            description={t(`${prepareKey}.pending.description`)}
          />
        ) : null}
        {viewModel.isVoteNotSynced ? (
          <FullTextBanner
            appearance="warning"
            title={t("cardano.undelegation.prepare.voteNotSynced.title")}
            description={t("cardano.undelegation.prepare.voteNotSynced.description")}
          />
        ) : null}
        {viewModel.error ? <ErrorBanner error={viewModel.error} /> : null}
        {viewModel.isMissingFunds ? <NotEnoughFundFeesAlert account={account} /> : null}
      </ScrollView>
      <Box lx={{ padding: "s16" }}>
        <Button
          appearance="base"
          size="lg"
          isFull
          disabled={!viewModel.canContinue}
          loading={viewModel.isLoading}
          onPress={viewModel.onContinue}
          testID="cardano-prepare-undelegation-continue"
        >
          {t("common.continue")}
        </Button>
      </Box>
    </SafeAreaView>
  );
}
