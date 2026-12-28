import React from "react";
import { useTranslation } from "react-i18next";
import { Banner } from "@ledgerhq/lumen-ui-react";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { TrackScreen } from "@shared/analytics-react";
import { useSelector } from "LLD/hooks/redux";
import ErrorBanner from "~/renderer/components/ErrorBanner";
import NotEnoughFundsToUnstake from "~/renderer/components/NotEnoughFundsToUnstake";
import { useMaybeAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { localeSelector } from "~/renderer/reducers/settings";
import { CLAIM_CATEGORIES, CLAIM_PAGE, CLAIM_PROPERTIES } from "../../claimAnalytics";
import { COPY } from "../copy";
import type { StepProps } from "../types";

function StepPrepareSummary({
  account,
  status,
  error,
  bridgePending,
  preparation,
  kind,
  onClose,
}: Readonly<StepProps>) {
  const { prepareKey } = COPY[kind];
  const { t } = useTranslation();
  const locale = useSelector(localeSelector);
  const unit = useMaybeAccountUnit(account);
  if (!account || !unit) return null;

  const statusError = bridgePending ? undefined : Object.values(status.errors)[0];
  const blockingError = error ?? statusError;
  const isFeeKnown = !bridgePending && !blockingError;
  const isPending = preparation === "pending";
  const isMissingFunds = blockingError?.name === "CardanoNotEnoughFunds";

  return (
    <div className="mx-40 flex flex-col gap-16" data-testid="cardano-prepare-undelegation">
      {kind === "claimRewards" && (
        <TrackScreen
          category={CLAIM_CATEGORIES.prepare}
          name="Step Summary"
          {...CLAIM_PROPERTIES}
        />
      )}
      <span className="body-2 text-base">{t(`${prepareKey}.reason`)}</span>
      <span className="body-2 text-base">{t(`${prepareKey}.transaction`)}</span>
      <div className="flex items-center justify-between gap-16">
        <span className="body-2 text-muted">{t("send.steps.details.fees")}</span>
        <span className="body-2-semi-bold text-base" data-testid="cardano-prepare-undelegation-fee">
          {isFeeKnown
            ? formatCurrencyUnit(unit, status.estimatedFees, {
                showCode: true,
                disableRounding: true,
                locale,
              })
            : "-"}
        </span>
      </div>
      {isPending && <Banner appearance="info" description={t(`${prepareKey}.pending`)} />}
      {preparation === "voteNotSynced" && (
        <Banner
          appearance="warning"
          description={t("cardano.unDelegation.prepare.voteNotSynced")}
        />
      )}
      {isMissingFunds && (
        <NotEnoughFundsToUnstake
          account={account}
          onClose={onClose}
          {...(kind === "claimRewards" && {
            page: CLAIM_PAGE,
            messageKey: "cardano.claimRewards.notEnoughFunds",
          })}
        />
      )}
      {blockingError && !isMissingFunds && !isPending && <ErrorBanner error={blockingError} />}
    </div>
  );
}

export default StepPrepareSummary;
