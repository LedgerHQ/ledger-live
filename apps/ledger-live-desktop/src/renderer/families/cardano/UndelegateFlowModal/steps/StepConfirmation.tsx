import { SyncOneAccountOnMount } from "@ledgerhq/live-common/bridge/react/index";
import { isTransactionRejected } from "@ledgerhq/live-common/families/cardano/drep";
import React from "react";
import { Trans } from "react-i18next";
import styled from "styled-components";
import { TrackScreen } from "@shared/analytics-react";
import Alert from "~/renderer/components/Alert";
import Box from "~/renderer/components/Box";
import BroadcastErrorDisclaimer from "~/renderer/components/BroadcastErrorDisclaimer";
import Button from "~/renderer/components/Button";
import ErrorDisplay from "~/renderer/components/ErrorDisplay";
import RetryButton from "~/renderer/components/RetryButton";
import SuccessDisplay from "~/renderer/components/SuccessDisplay";
import { multiline } from "~/renderer/styles/helpers";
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

const VARIANTS = {
  prepare: {
    trackingCategory: "Prepare Undelegation Cardano",
    successKey: "cardano.unDelegation.prepare.success",
  },
  undelegate: {
    trackingCategory: "Undelegation Cardano",
    successKey: "cardano.unDelegation.flow.steps.confirmation.success",
  },
} as const satisfies Record<UndelegateVariant, unknown>;

function StepConfirmation({
  t,
  optimisticOperation,
  error,
  signed,
  variant,
  onPrepareUndelegation,
}: Readonly<StepProps>) {
  const { trackingCategory, successKey } = VARIANTS[variant];
  if (optimisticOperation) {
    return (
      <Container>
        <TrackScreen category={trackingCategory} name="Step Confirmed" />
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
        <TrackScreen category={trackingCategory} name="Step Confirmation Error" />
        {signed ? (
          <BroadcastErrorDisclaimer
            title={<Trans i18nKey="cardano.unDelegation.flow.steps.confirmation.broadcastError" />}
          />
        ) : null}
        <ErrorDisplay error={error} withExportLogs />
        {signed && isTransactionRejected(error) && onPrepareUndelegation ? (
          <Alert type="primary" mt={4}>
            <Trans i18nKey="cardano.unDelegation.prepare.rejected" />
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
  onPrepareUndelegation,
}: Readonly<StepProps>) {
  return (
    <Box horizontal alignItems="right">
      <Button data-testid="modal-close-button" ml={2} onClick={onClose}>
        <Trans i18nKey="common.close" />
      </Button>
      {error && signed && isTransactionRejected(error) && onPrepareUndelegation ? (
        <Button ml={2} onClick={onPrepareUndelegation}>
          <Trans i18nKey="cardano.unDelegation.prepare.title" />
        </Button>
      ) : null}
      {error ? <RetryButton primary ml={2} onClick={onRetry} /> : null}
    </Box>
  );
}

export default StepConfirmation;
