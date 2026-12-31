import React from "react";
import { Trans } from "react-i18next";
import styled from "styled-components";
import { useFeature } from "@features/platform-feature-flags";
import { TrackScreen } from "@shared/analytics-react";
import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import {
  getDeregistrationKind,
  getVoteDelegationEffect,
  type DeregistrationKind,
} from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import Box from "~/renderer/components/Box";
import Button from "~/renderer/components/Button";
import FormattedVal from "~/renderer/components/FormattedVal";
import Text from "~/renderer/components/Text";
import CounterValue from "~/renderer/components/CounterValue";
import ErrorBanner from "~/renderer/components/ErrorBanner";
import TranslatedError from "~/renderer/components/TranslatedError";
import { CLAIM_CATEGORIES, CLAIM_SCREEN_PROPERTIES } from "../../claimAnalytics";
import { COPY } from "../copy";
import { StepProps } from "../types";
import BigNumber from "bignumber.js";
import Alert from "~/renderer/components/Alert";
import { useMaybeAccountUnit } from "~/renderer/hooks/useAccountUnit";
import IconExclamationCircle from "~/renderer/icons/ExclamationCircle";
import NotEnoughFundsToUnstake from "~/renderer/components/NotEnoughFundsToUnstake";

const FromToWrapper = styled.div``;
const Separator = styled.div`
  height: 1px;
  background: ${p => p.theme.colors.neutral.c40};
  width: 100%;
  margin: 15px 0;
`;

const VOTE_DISCLOSURE_KEYS = {
  effective: "cardano.unDelegation.voteEnds",
  unknown: "cardano.unDelegation.voteMayEnd",
  notEffective: undefined,
} as const;

const getShownErrors = ({ kind, error, status, bridgePending }: StepProps) => {
  const { errors } = status;
  // The claim shows every error in the banner: the low-balance block speaks about unstaking.
  if (kind === "claimRewards") {
    return { bannerError: error ?? (bridgePending ? undefined : Object.values(errors)[0]) };
  }
  if ((error ?? errors.amount)?.name === "CardanoNotEnoughFunds") {
    return { notEnoughFundsError: true };
  }
  if (error) return { bannerError: error };
  return { displayError: errors.amount?.message ? errors.amount : undefined };
};

function DeregistrationDetails({
  account,
  kind,
}: Readonly<{ account: CardanoAccount; kind: DeregistrationKind }>) {
  const isVoteDelegationEnabled = useFeature("cardanoVoteDelegation")?.enabled === true;
  const accountUnit = useMaybeAccountUnit(account);
  const { messageKey } = COPY[getDeregistrationKind(account) ?? kind];
  const deposit = account.cardanoResources.delegation?.deposit ?? 0;
  const voteDisclosureKey = isVoteDelegationEnabled
    ? VOTE_DISCLOSURE_KEYS[getVoteDelegationEffect(account)]
    : undefined;

  return (
    <>
      <Box>
        <Box horizontal alignItems="center">
          <Box flex={1}>
            <Text ff="Inter" color="neutral.c100" fontSize={4} ml={2}>
              <Trans i18nKey={messageKey} />
            </Text>
            {voteDisclosureKey ? (
              <Text ff="Inter" color="neutral.c100" fontSize={4} ml={2} mt={2}>
                <Trans i18nKey={voteDisclosureKey} />
              </Text>
            ) : null}
          </Box>
        </Box>
      </Box>
      <Separator />

      <Box horizontal justifyContent="space-between" mt={1}>
        <Text ff="Inter|Medium" color="neutral.c60" fontSize={4}>
          <Trans i18nKey="cardano.unDelegation.refund" />
        </Text>
        <Box data-testid="undelegate-deposit-refund">
          <FormattedVal
            color={"neutral.c80"}
            disableRounding
            unit={accountUnit}
            alwaysShowValue
            val={new BigNumber(deposit)}
            fontSize={4}
            inline
            showCode
          />
        </Box>
      </Box>
    </>
  );
}

function StepSummary(props: StepProps) {
  const { account, transaction, status, kind } = props;
  const { estimatedFees, warnings } = status;
  const { feeTooHigh, voteDelegation } = warnings;
  const isClaim = kind === "claimRewards";
  const { bannerError, displayError, notEnoughFundsError } = getShownErrors(props);

  const accountUnit = useMaybeAccountUnit(account);
  if (!account || !transaction) return null;
  if (!account.cardanoResources.delegation) {
    return isClaim && bannerError ? <ErrorBanner error={bannerError} /> : null;
  }

  const feesCurrency = getAccountCurrency(account);
  const { rewards } = account.cardanoResources.delegation;

  return (
    <Box flow={4} mx={40}>
      {isClaim ? (
        <TrackScreen
          category={CLAIM_CATEGORIES.execute}
          name="Step Summary"
          {...CLAIM_SCREEN_PROPERTIES}
        />
      ) : null}
      {bannerError && <ErrorBanner error={bannerError} />}
      {voteDelegation ? <ErrorBanner error={voteDelegation} warning /> : null}

      <FromToWrapper>
        {isClaim ? null : <DeregistrationDetails account={account} kind={kind} />}
        {rewards.gt(0) ? (
          <Box horizontal justifyContent="space-between" mt={2}>
            <Text ff="Inter|Medium" color="neutral.c60" fontSize={4}>
              <Trans i18nKey="cardano.unDelegation.withdrawnRewards" />
            </Text>
            <Box data-testid="undelegate-withdrawn-rewards">
              <FormattedVal
                color={"neutral.c80"}
                disableRounding
                unit={accountUnit}
                alwaysShowValue
                val={rewards}
                fontSize={4}
                inline
                showCode
              />
            </Box>
          </Box>
        ) : null}
        <Separator />
        <Box horizontal justifyContent="space-between">
          <Text
            ff="Inter|Medium"
            color="neutral.c60"
            fontSize={4}
            data-testid="undelegate-fees-label"
          >
            <Trans i18nKey="send.steps.details.fees" />
          </Text>
          <Box>
            <FormattedVal
              color={feeTooHigh ? "legacyWarning" : "neutral.c80"}
              disableRounding
              unit={accountUnit}
              alwaysShowValue
              val={estimatedFees}
              fontSize={4}
              inline
              showCode
            />
            <Box textAlign="right">
              <CounterValue
                color={feeTooHigh ? "legacyWarning" : "neutral.c70"}
                fontSize={3}
                currency={feesCurrency}
                value={estimatedFees}
                alwaysShowSign={false}
                alwaysShowValue
              />
            </Box>
          </Box>
        </Box>
        {feeTooHigh ? (
          <Box horizontal justifyContent="flex-end" alignItems="center" color="legacyWarning">
            <IconExclamationCircle size={10} />
            <Text
              ff="Inter|Medium"
              fontSize={2}
              style={{
                marginLeft: "5px",
              }}
            >
              <TranslatedError error={feeTooHigh} />
            </Text>
          </Box>
        ) : null}
      </FromToWrapper>
      {displayError ? (
        <Box grow>
          <Alert type="error">
            <TranslatedError error={displayError} field="title" />
          </Alert>
        </Box>
      ) : null}
      {notEnoughFundsError ? (
        <NotEnoughFundsToUnstake account={account} onClose={props.onClose} />
      ) : null}
    </Box>
  );
}
export default React.memo(StepSummary);

export function StepSummaryFooter({
  transitionTo,
  status,
  bridgePending,
  transaction,
  preparation,
  error,
  onClose,
  account,
  kind,
}: StepProps) {
  const { errors } = status;
  const canNext =
    Object.keys(errors).length === 0 &&
    !bridgePending &&
    !error &&
    transaction &&
    preparation !== "pending" &&
    !(kind === "claimRewards" && account?.pendingOperations.length);
  return (
    <Box horizontal justifyContent="flex-end" flow={2} grow>
      <Button mr={1} onClick={onClose}>
        <Trans i18nKey="common.cancel" />
      </Button>
      <Button
        id="undelegate-continue-button"
        data-testid="undelegate-continue-button"
        disabled={!canNext}
        primary
        onClick={() => transitionTo("connectDevice")}
      >
        <Trans i18nKey="common.continue" />
      </Button>
    </Box>
  );
}
