import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { AlgorandAccount, AlgorandOperation } from "@ledgerhq/live-common/families/algorand/types";
import { formatMemo } from "@ledgerhq/live-common/families/algorand/ui";
import BigNumber from "bignumber.js";
import React from "react";
import { Trans } from "react-i18next";
import { useSelector } from "LLD/hooks/redux";
import styled from "styled-components";
import Box from "~/renderer/components/Box/Box";
import CounterValue from "~/renderer/components/CounterValue";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import FormattedVal from "~/renderer/components/FormattedVal";
import ConfirmationCheck, {
  Container,
} from "~/renderer/components/OperationsList/ConfirmationCheck";
import ToolTip from "~/renderer/components/Tooltip";
import {
  OpDetailsData,
  OpDetailsSection,
  OpDetailsTitle,
} from "~/renderer/drawers/OperationDetails/styledComponents";
import ClaimRewards from "~/renderer/icons/ClaimReward";
import { localeSelector } from "~/renderer/reducers/settings";
import {
  AmountCellProps,
  AmountTooltipProps,
  ConfirmationCellProps,
  OperationDetailsExtraProps,
} from "../types";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";

const CellIcon = styled(Box)<{ index: number }>`
  flex: 1 0 50%;
  overflow: visible;
  z-index: ${p => p.index};
  transform: translateX(-50%);
`;
const Spacer = styled(Box)`
  flex: 1 0 0%;
  transition all .2s ease-in-out;
`;
const Cell = styled(Box).attrs(() => ({
  pl: 4,
  horizontal: true,
  alignItems: "center",
  justifyContent: "center",
  width: 24,
}))`
  box-sizing: content-box;
  &:hover {
    ${Spacer} {
      flex: 1.5 0 33%;
    }
  }
`;

const OperationDetailsExtra = ({
  account,
  operation,
}: OperationDetailsExtraProps<AlgorandAccount, AlgorandOperation>) => {
  const unit = useAccountUnit(account);
  const currency = getAccountCurrency(account);
  const { rewards, assetId } = operation.extra;
  const memo = formatMemo(operation);

  return (
    <>
      {rewards && rewards instanceof BigNumber && rewards.gt(0) && (
        <OpDetailsSection>
          <OpDetailsTitle>
            <Trans i18nKey={"operationDetails.extra.rewards"} />
          </OpDetailsTitle>
          <OpDetailsData>
            <Box alignItems="flex-end">
              <FormattedVal unit={unit} showCode val={rewards} color="neutral.c80" />
              <Box horizontal justifyContent="flex-end">
                <CounterValue
                  color="neutral.c70"
                  fontSize={3}
                  currency={currency}
                  value={rewards}
                  subMagnitude={1}
                  prefix={
                    <Box
                      mr={1}
                      color="neutral.c70"
                      style={{
                        width: "auto",
                      }}
                    >
                      {"≈"}
                    </Box>
                  }
                />
              </Box>
            </Box>
          </OpDetailsData>
        </OpDetailsSection>
      )}
      {assetId && (
        <OpDetailsSection>
          <OpDetailsTitle>
            <Trans i18nKey={"operationDetails.extra.assetId"} />
          </OpDetailsTitle>
          <OpDetailsData>{assetId}</OpDetailsData>
        </OpDetailsSection>
      )}
      {memo && (
        <OpDetailsSection>
          <OpDetailsTitle>
            <Trans i18nKey={"operationDetails.extra.memo"} />
          </OpDetailsTitle>
          <OpDetailsData>{memo}</OpDetailsData>
        </OpDetailsSection>
      )}
    </>
  );
};

const AmountCell = ({ amount, operation, currency, unit }: AmountCellProps<AlgorandOperation>) => {
  const reward = operation.extra.rewards ?? BigNumber(0);
  const discreet = useDiscreetMode();
  const locale = useSelector(localeSelector);
  const formatConfig = {
    disableRounding: true,
    alwaysShowSign: false,
    showCode: true,
    discreet,
    locale,
  };
  return (
    <>
      <ToolTip
        content={
          reward.gt(0) ? (
            <Trans
              i18nKey="algorand.operationEarnedRewards"
              values={{
                amount: formatCurrencyUnit(unit, reward, formatConfig),
              }}
            >
              <b></b>
            </Trans>
          ) : null
        }
      >
        <FormattedVal
          val={amount}
          unit={unit}
          showCode
          fontSize={4}
          alwaysShowSign
          color={amount.isNegative() ? "neutral.c80" : undefined}
        />
      </ToolTip>
      <CounterValue
        color="neutral.c70"
        fontSize={3}
        alwaysShowSign
        date={operation.date}
        currency={currency}
        value={amount}
      />
    </>
  );
};

const ConfirmationCell = ({
  operation,
  isConfirmed,
  marketColor,
  hasFailed,
  t,
  withTooltip = true,
  style,
}: ConfirmationCellProps<AlgorandOperation>) => {
  const reward = operation.extra.rewards ?? BigNumber(0);
  return (
    <Cell alignItems="center" justifyContent="flex-start" style={style}>
      {reward.gt(0) ? (
        <>
          <CellIcon index={1}>
            <ConfirmationCheck
              type={operation.type}
              isConfirmed={isConfirmed}
              marketColor={marketColor}
              hasFailed={operation.hasFailed}
              t={t}
              withTooltip={withTooltip}
            />
          </CellIcon>
          <Spacer />
          <CellIcon index={0}>
            <ToolTip content={withTooltip ? t("algorand.operationHasRewards") : null}>
              <Container
                type={"REWARD"}
                isConfirmed={isConfirmed}
                marketColor={marketColor}
                hasFailed={hasFailed}
              >
                <ClaimRewards size={12} />
              </Container>
            </ToolTip>
          </CellIcon>
        </>
      ) : (
        <ConfirmationCheck
          type={operation.type}
          isConfirmed={isConfirmed}
          marketColor={marketColor}
          hasFailed={operation.hasFailed}
          t={t}
          withTooltip={withTooltip}
        />
      )}
    </Cell>
  );
};
const AmountTooltip = ({ operation, amount, unit }: AmountTooltipProps<AlgorandOperation>) => {
  const discreet = useDiscreetMode();
  const locale = useSelector(localeSelector);
  const formatConfig = {
    disableRounding: true,
    alwaysShowSign: false,
    discreet,
    locale,
  };
  const reward = operation.extra.rewards ?? BigNumber(0);
  const initialAmount = amount.minus(reward);
  return reward.gt(0) ? (
    <Trans
      i18nKey="algorand.operationDetailsAmountBreakDown"
      values={{
        initialAmount: formatCurrencyUnit(unit, initialAmount, {
          ...formatConfig,
          showCode: true,
        }),
        reward: formatCurrencyUnit(unit, reward, formatConfig),
      }}
    >
      <b></b>
    </Trans>
  ) : null;
};
const amountCell = {
  OUT: AmountCell,
  IN: AmountCell,
};
const confirmationCell = {
  OUT: ConfirmationCell,
  IN: ConfirmationCell,
};
const amountTooltip = {
  OUT: AmountTooltip,
  IN: AmountTooltip,
};

export default {
  OperationDetailsExtra,
  amountCell,
  confirmationCell,
  amountTooltip,
};
