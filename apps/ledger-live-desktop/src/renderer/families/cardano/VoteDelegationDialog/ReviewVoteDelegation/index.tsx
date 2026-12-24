import React from "react";
import type BigNumber from "bignumber.js";
import { useTranslation } from "react-i18next";
import { Banner, Button, Divider, Skeleton } from "@ledgerhq/lumen-ui-react";
import { LedgerLogo } from "@ledgerhq/lumen-ui-react/symbols";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { TrackScreen } from "@shared/analytics-react";
import { useSelector } from "LLD/hooks/redux";
import TranslatedError from "~/renderer/components/TranslatedError";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { localeSelector } from "~/renderer/reducers/settings";
import { getVoteProperties } from "../../governanceAnalytics";
import { StepScreen } from "../components/StepScreen";
import { VoteDelegationSignature } from "../Signature";
import type { VoteTarget } from "../types";
import { useReviewVoteDelegationViewModel } from "./useReviewVoteDelegationViewModel";

type Props = Readonly<{
  account: CardanoAccount;
  voteTarget: VoteTarget;
  dRepName?: string;
  onBack: () => void;
  onClose: () => void;
}>;

type RowProps = Readonly<{
  label: string;
  description?: string;
  children: React.ReactNode;
  testID: string;
}>;

function Row({ label, description, children, testID }: RowProps) {
  return (
    <div className="flex flex-col gap-4" data-testid={testID}>
      <div className="flex items-start justify-between gap-16">
        <span className="shrink-0 body-2 text-muted">{label}</span>
        <span className="min-w-0 text-end body-2-semi-bold break-words text-base">{children}</span>
      </div>
      {description ? <span className="body-3 break-words text-muted">{description}</span> : null}
    </div>
  );
}

export function ReviewVoteDelegation({ account, voteTarget, dRepName, onBack, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const locale = useSelector(localeSelector);
  const unit = useAccountUnit(account);
  const viewModel = useReviewVoteDelegationViewModel({ account, voteTarget, onClose });
  const { signature, issue, status } = viewModel;

  if (signature.phase !== "review") {
    return <VoteDelegationSignature signature={signature} onClose={onClose} />;
  }

  const hasTitleOnly =
    issue &&
    i18n.exists(`errors.${issue.name}.title`) &&
    !i18n.exists(`errors.${issue.name}.description`);
  const isFeeUnknown = Boolean(issue) && (viewModel.isPending || status.estimatedFees.isZero());

  const formatAmount = (value: BigNumber) =>
    formatCurrencyUnit(unit, value, { showCode: true, locale, disableRounding: true });

  return (
    <StepScreen
      title={t("cardano.voteDelegation.flow.review.title")}
      onBack={onBack}
      onClose={onClose}
    >
      <TrackScreen category="Vote delegation" name="Review" {...getVoteProperties(voteTarget)} />
      {issue ? (
        <Banner
          appearance="error"
          description={
            <>
              <span className="block">
                <TranslatedError error={issue} field="title" />
              </span>
              {hasTitleOnly ? null : <TranslatedError error={issue} field="description" />}
            </>
          }
          data-testid="cardano-vote-review-error"
        />
      ) : null}
      <Row
        label={t("cardano.voteDelegation.flow.review.target")}
        description={
          voteTarget.type === "drep"
            ? voteTarget.dRepId
            : t(`cardano.voteDelegation.${voteTarget.type}Description`)
        }
        testID="cardano-vote-review-target"
      >
        {voteTarget.type === "drep"
          ? (dRepName ?? t("cardano.voteDelegation.flow.dRep.unnamed"))
          : t(`cardano.voteTarget.${voteTarget.type}`)}
      </Row>
      <Divider />
      <Row
        label={t("cardano.voteDelegation.flow.review.networkFee")}
        testID="cardano-vote-review-fee"
      >
        {isFeeUnknown ? "-" : null}
        {!isFeeUnknown && viewModel.isPending ? (
          <Skeleton className="h-16 w-80 rounded-full" aria-hidden />
        ) : null}
        {!isFeeUnknown && !viewModel.isPending ? formatAmount(status.estimatedFees) : null}
      </Row>
      {status.deposit ? (
        <Row
          label={t("cardano.delegation.stakeKeyRegistrationDeposit")}
          description={t("cardano.voteDelegation.flow.review.depositRefundable")}
          testID="cardano-vote-review-deposit"
        >
          {formatAmount(status.deposit)}
        </Row>
      ) : null}
      <Button
        appearance="base"
        size="lg"
        isFull
        icon={LedgerLogo}
        loading={viewModel.isContinueLoading}
        disabled={viewModel.isContinueDisabled}
        onClick={viewModel.onContinue}
        data-testid="cardano-vote-review-continue"
      >
        {t("common.continue")}
      </Button>
    </StepScreen>
  );
}
