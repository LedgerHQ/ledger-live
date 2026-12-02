import React from "react";
import {
  DescriptionItem,
  DescriptionItemLabel,
  DescriptionItemLeading,
  DescriptionItemTrailing,
  DescriptionItemValue,
  Skeleton,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
import { skipToken } from "@reduxjs/toolkit/query";
import { useCalculateCountervalueCallback } from "@features/platform-market-countervalues";
import { findSubAccountById } from "@ledgerhq/live-common/account/index";
import { getIssuerFeeAmount } from "@ledgerhq/live-common/families/xrp/logicPublic";
import { useGetIssuerFeeQuery } from "@ledgerhq/live-common/families/xrp/state-manager/api";
import { formatFeesValue } from "@ledgerhq/live-common/flows/send/utils/networkFeesDisplay";
import { useSelector } from "~/context/hooks";
import { useLocale, useTranslation } from "~/context/Locale";
import { counterValueCurrencySelector } from "~/reducers/settings";
import type { AmountFooterRowProps } from "~/screens/SendFunds/utils/customSendFlow";

function IssuerFeeRow(props: Readonly<{ label: string; children?: React.ReactNode }>) {
  const styles = useStyleSheet(
    theme => ({
      row: {
        alignItems: "center",
        paddingBottom: theme.spacings.s16,
      },
    }),
    [],
  );

  return (
    <DescriptionItem size="sm" style={styles.row} testID="xrp-send-issuer-fee-row">
      <DescriptionItemLeading>
        <DescriptionItemLabel>{props.label}</DescriptionItemLabel>
      </DescriptionItemLeading>
      <DescriptionItemTrailing>
        {props.children ?? (
          <Skeleton
            testID="xrp-send-issuer-fee-loading"
            lx={{ height: "s12", width: "s64", borderRadius: "full" }}
          />
        )}
      </DescriptionItemTrailing>
    </DescriptionItem>
  );
}

export function SendAmountFooterRow({
  account,
  transaction,
  status,
  bridgePending,
}: Readonly<AmountFooterRowProps>) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const calculateCountervalue = useCalculateCountervalueCallback({ to: counterValueCurrency });

  const tokenAccount = findSubAccountById(account, transaction.subAccountId ?? "");
  const feeRate = useGetIssuerFeeQuery(tokenAccount?.token ?? skipToken);
  if (!tokenAccount || !status) return null;

  const hasFeeRate = typeof feeRate.data === "string" && Number(feeRate.data) > 0;
  const hasAmount = transaction.useAllAmount || transaction.amount.gt(0);
  const isFeeComputing = bridgePending && hasAmount;
  if (isFeeComputing && hasFeeRate) return <IssuerFeeRow label={t("xrp.send.issuerFee")} />;

  const issuerFee = getIssuerFeeAmount(status);
  if (!issuerFee) return null;

  const { displayFeesValue, secondaryFeesValue } = formatFeesValue({
    estimatedFees: issuerFee,
    estimatedFeesCountervalue: calculateCountervalue(tokenAccount.token, issuerFee),
    fiatUnit: counterValueCurrency.units[0],
    displayUnit: tokenAccount.token.units[0],
    locale,
    mode: "both",
  });

  return (
    <IssuerFeeRow label={t("xrp.send.issuerFee")}>
      <DescriptionItemValue testID="xrp-send-issuer-fee-value">
        {displayFeesValue}
      </DescriptionItemValue>
      {secondaryFeesValue ? (
        <Text
          typography="body3"
          lx={{ color: "muted" }}
          testID="xrp-send-issuer-fee-secondary-value"
        >
          {secondaryFeesValue}
        </Text>
      ) : null}
    </IssuerFeeRow>
  );
}
