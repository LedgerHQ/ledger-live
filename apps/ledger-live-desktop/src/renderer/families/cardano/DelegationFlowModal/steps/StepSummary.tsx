import React from "react";
import { Trans } from "react-i18next";
import styled from "styled-components";
import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import { getLedgerPoolIds } from "@ledgerhq/live-common/families/cardano/staking";
import Box from "~/renderer/components/Box";
import Button from "~/renderer/components/Button";
import Ellipsis from "~/renderer/components/Ellipsis";
import FormattedVal from "~/renderer/components/FormattedVal";
import Text from "~/renderer/components/Text";
import CounterValue from "~/renderer/components/CounterValue";
import { StepProps } from "../types";
import CardanoLedgerPoolIcon from "../LedgerPoolIcon";
import BigNumber from "bignumber.js";
import { useMaybeAccountUnit } from "~/renderer/hooks/useAccountUnit";
import IconExclamationCircle from "~/renderer/icons/ExclamationCircle";
import TranslatedError from "~/renderer/components/TranslatedError";

const FromToWrapper = styled.div``;
const Separator = styled.div`
  height: 1px;
  background: ${p => p.theme.colors.neutral.c40};
  width: 100%;
  margin: 15px 0;
`;

function StepSummary(props: StepProps) {
  const { account, transaction, status, selectedPool } = props;

  const feesUnit = useMaybeAccountUnit(account);
  if (!account || !transaction || !transaction.protocolParams) return null;

  const { estimatedFees, warnings } = status;
  const { feeTooHigh } = warnings;
  const feesCurrency = getAccountCurrency(account);
  const showDeposit = !account.cardanoResources?.delegation?.status;
  const stakeKeyDeposit = transaction.protocolParams.stakeKeyDeposit;
  return (
    <Box flow={4} mx={40}>
      <FromToWrapper>
        <Box>
          <Box horizontal alignItems="center">
            <Box flex={1}>
              <Text ff="Inter|Medium" color="neutral.c60" fontSize={4}>
                <Trans i18nKey="cardano.delegation.delegatingTo" />
              </Text>
              <Ellipsis mt={2}>
                <Box horizontal alignItems="center">
                  <CardanoLedgerPoolIcon
                    validator={selectedPool}
                    ledgerPoolIds={getLedgerPoolIds(account.currency)}
                  />
                  <Text
                    ff="Inter"
                    color="neutral.c100"
                    fontSize={4}
                    ml={2}
                    data-testid="validator-name-label"
                  >
                    {`${selectedPool.name} [${selectedPool.ticker}]`}
                  </Text>
                </Box>
              </Ellipsis>
            </Box>
          </Box>
        </Box>
        <Box horizontal justifyContent="space-between" mt={1}>
          <Text ff="Inter|Medium" color="neutral.c60" fontSize={4}>
            <Trans i18nKey="cardano.delegation.cost" />
          </Text>
          <Box>
            <FormattedVal
              color={"neutral.c80"}
              disableRounding
              unit={feesUnit}
              alwaysShowValue
              val={new BigNumber(selectedPool.cost)}
              fontSize={4}
              inline
              showCode
            />
          </Box>
        </Box>
        <Box horizontal justifyContent="space-between" mt={1}>
          <Text ff="Inter|Medium" color="neutral.c60" fontSize={4}>
            <Trans i18nKey="cardano.delegation.commission" />
          </Text>
          <Box>
            <Text ff="Inter|Medium" color="neutral.c80" fontSize={4}>
              {selectedPool.margin} %
            </Text>
          </Box>
        </Box>
        <Separator />
        {showDeposit ? (
          <Box horizontal justifyContent="space-between">
            <Text ff="Inter|Medium" color="neutral.c60" fontSize={4}>
              <Trans i18nKey="cardano.delegation.stakeKeyRegistrationDeposit" />
            </Text>
            <Box>
              <FormattedVal
                color={"neutral.c80"}
                disableRounding
                unit={feesUnit}
                alwaysShowValue
                val={new BigNumber(stakeKeyDeposit)}
                fontSize={4}
                inline
                showCode
              />
            </Box>
          </Box>
        ) : null}
        <Box horizontal justifyContent="space-between">
          <Text ff="Inter|Medium" color="neutral.c60" fontSize={4}>
            <Trans i18nKey="send.steps.details.fees" />
          </Text>
          <Box>
            <FormattedVal
              data-testid="fees-amount-step-summary"
              color={feeTooHigh ? "legacyWarning" : "neutral.c80"}
              disableRounding
              unit={feesUnit}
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
    </Box>
  );
}

export function StepSummaryFooter({ transitionTo }: StepProps) {
  const canNext = true;
  return (
    <>
      <Box horizontal>
        <Button mr={1} onClick={() => transitionTo("validator")}>
          <Trans i18nKey="common.back" />
        </Button>
        <Button
          id="delegate-continue-button"
          disabled={!canNext}
          primary
          onClick={() => transitionTo("connectDevice")}
        >
          <Trans i18nKey="common.continue" />
        </Button>
      </Box>
    </>
  );
}

export default React.memo(StepSummary);
