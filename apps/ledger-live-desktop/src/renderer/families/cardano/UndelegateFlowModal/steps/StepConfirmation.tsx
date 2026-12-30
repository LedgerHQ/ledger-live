import { SyncOneAccountOnMount } from "@ledgerhq/live-common/bridge/react/index";
import { isTransactionRejected } from "@ledgerhq/live-common/families/cardano/drep";
import React, { useEffect } from "react";
import { Trans } from "react-i18next";
import styled from "styled-components";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import Alert from "~/renderer/components/Alert";
import Box from "~/renderer/components/Box";
import BroadcastErrorDisclaimer from "~/renderer/components/BroadcastErrorDisclaimer";
import Button from "~/renderer/components/Button";
import ErrorDisplay from "~/renderer/components/ErrorDisplay";
import RetryButton from "~/renderer/components/RetryButton";
import SuccessDisplay from "~/renderer/components/SuccessDisplay";
import { multiline } from "~/renderer/styles/helpers";
import { CLAIM_CATEGORIES, CLAIM_PROPERTIES, CLAIM_SCREEN_PROPERTIES } from "../../claimAnalytics";
import { GOVERNANCE_PROPERTIES } from "../../governanceAnalytics";
import { COPY } from "../copy";
import type { StepProps, UndelegateVariant } from "../types";

const Container = styled(Box).attrs(() => ({
  alignItems: "center",
  grow: true,
  color: "neutral.c100",
}))<{
  shouldSpace?: boolean;
}>`
  justify-content: ${p => (p.shouldSpace ? "space-between" : "center")};
`;

const TRACKING_CATEGORIES = {
  prepare: "Prepare Undelegation Cardano",
  execute: "Undelegation Cardano",
} as const satisfies Record<UndelegateVariant, string>;

function StepConfirmation({
  t,
  optimisticOperation,
  error,
  signed,
  variant,
  kind,
  onPrepareUndelegation,
  account,
}: Readonly<StepProps>) {
  const { prepareKey } = COPY[kind];
  const successKey =
    variant === "prepare" ? (`${prepareKey}.success` as const) : COPY[kind].successKey;
  const tracking =
    kind === "claimRewards"
      ? { category: CLAIM_CATEGORIES[variant], ...CLAIM_SCREEN_PROPERTIES }
      : {
          category: TRACKING_CATEGORIES[variant],
          ...(kind !== "undelegate" && GOVERNANCE_PROPERTIES),
        };
  const isClaimSent = !!optimisticOperation && kind === "claimRewards" && variant === "execute";
  useEffect(() => {
    if (isClaimSent) track("claim_rewards_completed", CLAIM_PROPERTIES);
  }, [isClaimSent]);
  if (optimisticOperation) {
    return (
      <Container>
        <TrackScreen {...tracking} name="Step Confirmed" />
        <SyncOneAccountOnMount priority={100} accountId={optimisticOperation.accountId} />
        <SuccessDisplay
          title={<Trans i18nKey={`${successKey}.title`} />}
          description={multiline(t(`${successKey}.text`))}
        />
      </Container>
    );
  }
  if (error) {
    return (
      <Container shouldSpace={signed}>
        <TrackScreen {...tracking} name="Step Confirmation Error" />
        {signed ? (
          <BroadcastErrorDisclaimer
            title={<Trans i18nKey="cardano.unDelegation.flow.steps.confirmation.broadcastError" />}
          />
        ) : null}
        <ErrorDisplay error={error} withExportLogs />
        {signed &&
        isTransactionRejected(error) &&
        kind === "claimRewards" &&
        variant === "execute" &&
        account ? (
          <SyncOneAccountOnMount priority={100} accountId={account.id} />
        ) : null}
        {signed && isTransactionRejected(error) && onPrepareUndelegation ? (
          <Alert type="primary" mt={4}>
            <Trans i18nKey={`${prepareKey}.rejected`} />
          </Alert>
        ) : null}
      </Container>
    );
  }
  return null;
}

export function StepConfirmationFooter({
  onRetry,
  error,
  onClose,
  signed,
  kind,
  onPrepareUndelegation,
}: Readonly<StepProps>) {
  return (
    <Box horizontal alignItems="right">
      <Button data-testid="modal-close-button" ml={2} onClick={onClose}>
        <Trans i18nKey="common.close" />
      </Button>
      {error && signed && isTransactionRejected(error) && onPrepareUndelegation ? (
        <Button ml={2} onClick={onPrepareUndelegation}>
          <Trans i18nKey={`${COPY[kind].prepareKey}.title`} />
        </Button>
      ) : null}
      {error ? <RetryButton primary ml={2} onClick={onRetry} /> : null}
    </Box>
  );
}

export default StepConfirmation;
