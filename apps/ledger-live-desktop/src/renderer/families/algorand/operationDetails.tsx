import { AlgorandAccount, AlgorandOperation } from "@ledgerhq/live-common/families/algorand/types";
import { formatMemo } from "@ledgerhq/live-common/families/algorand/ui";
import React from "react";
import { Trans } from "react-i18next";
import styled from "styled-components";
import Box from "~/renderer/components/Box/Box";
import CounterValue from "~/renderer/components/CounterValue";
import FormattedVal from "~/renderer/components/FormattedVal";
import ConfirmationCheck from "~/renderer/components/OperationsList/ConfirmationCheck";
import {
  OpDetailsData,
  OpDetailsSection,
  OpDetailsTitle,
} from "~/renderer/drawers/OperationDetails/styledComponents";
import { AmountCellProps, ConfirmationCellProps, OperationDetailsExtraProps } from "../types";

const Cell = styled(Box).attrs(() => ({
  pl: 4,
  horizontal: true,
  alignItems: "center",
  justifyContent: "center",
  width: 24,
}))`
  box-sizing: content-box;
`;

const OperationDetailsExtra = ({
  operation,
}: OperationDetailsExtraProps<AlgorandAccount, AlgorandOperation>) => {
  const { assetId } = operation.extra;
  const memo = formatMemo(operation);

  return (
    <>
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

const AmountCell = ({ amount, operation, currency, unit }: AmountCellProps<AlgorandOperation>) => (
  <>
    <FormattedVal
      val={amount}
      unit={unit}
      showCode
      fontSize={4}
      alwaysShowSign
      color={amount.isNegative() ? "neutral.c80" : undefined}
    />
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

const ConfirmationCell = ({
  operation,
  isConfirmed,
  marketColor,
  t,
  withTooltip = true,
  style,
}: ConfirmationCellProps<AlgorandOperation>) => (
  <Cell alignItems="center" justifyContent="flex-start" style={style}>
    <ConfirmationCheck
      type={operation.type}
      isConfirmed={isConfirmed}
      marketColor={marketColor}
      hasFailed={operation.hasFailed}
      t={t}
      withTooltip={withTooltip}
    />
  </Cell>
);
const amountCell = {
  OUT: AmountCell,
  IN: AmountCell,
};
const confirmationCell = {
  OUT: ConfirmationCell,
  IN: ConfirmationCell,
};

export default {
  OperationDetailsExtra,
  amountCell,
  confirmationCell,
};
