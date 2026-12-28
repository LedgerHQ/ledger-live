import React from "react";
import BigNumber from "bignumber.js";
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
import type { StepProps } from "../types";

function StepClaimSummary({ account, status, error, bridgePending, onClose }: Readonly<StepProps>) {
  const { t } = useTranslation();
  const locale = useSelector(localeSelector);
  const unit = useMaybeAccountUnit(account);
  if (!account || !unit) return null;

  const statusError = bridgePending ? undefined : Object.values(status.errors)[0];
  const blockingError = error ?? statusError;
  const isFeeKnown = !bridgePending && !blockingError;
  const isMissingFunds = blockingError?.name === "CardanoNotEnoughFunds";
  const isPending = account.pendingOperations.length > 0;
  const { voteDelegation } = status.warnings;
  const format = (amount: BigNumber) =>
    formatCurrencyUnit(unit, amount, { showCode: true, disableRounding: true, locale });

  return (
    <div className="mx-40 flex flex-col gap-16" data-testid="cardano-claim-summary">
      <TrackScreen category={CLAIM_CATEGORIES.execute} name="Step Summary" {...CLAIM_PROPERTIES} />
      <div className="flex items-center justify-between gap-16">
        <span className="body-2 text-muted">{t("delegation.rewards")}</span>
        <span className="body-2-semi-bold text-base" data-testid="cardano-claim-rewards">
          {format(account.cardanoResources.delegation?.rewards ?? new BigNumber(0))}
        </span>
      </div>
      <div className="flex items-center justify-between gap-16">
        <span className="body-2 text-muted">{t("send.steps.details.fees")}</span>
        <span className="body-2-semi-bold text-base" data-testid="cardano-claim-fee">
          {isFeeKnown ? format(status.estimatedFees) : "-"}
        </span>
      </div>
      {isPending && <Banner appearance="info" description={t("cardano.claimRewards.pending")} />}
      {voteDelegation && !bridgePending && (
        <Banner
          appearance="warning"
          title={t(`errors.${voteDelegation.name}.title`)}
          description={t(`errors.${voteDelegation.name}.description`)}
        />
      )}
      {isMissingFunds && (
        <NotEnoughFundsToUnstake
          account={account}
          onClose={onClose}
          page={CLAIM_PAGE}
          messageKey="cardano.claimRewards.notEnoughFunds"
        />
      )}
      {blockingError && !isMissingFunds && <ErrorBanner error={blockingError} />}
    </div>
  );
}

export default StepClaimSummary;
