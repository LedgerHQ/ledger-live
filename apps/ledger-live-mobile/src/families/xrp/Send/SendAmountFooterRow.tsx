import React, { useCallback } from "react";
import { Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BottomSheet,
  BottomSheetHeader,
  BottomSheetView,
  DescriptionItem,
  DescriptionItemLabel,
  DescriptionItemLeading,
  DescriptionItemTrailing,
  DescriptionItemValue,
  Text,
  useBottomSheetRef,
} from "@ledgerhq/lumen-ui-rnative";
import { Information } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
import { useCalculateCountervalueCallback } from "@features/platform-market-countervalues";
import { findSubAccountById } from "@ledgerhq/live-common/account/index";
import { getIssuerFeeAmount } from "@ledgerhq/live-common/families/xrp/logicPublic";
import { formatFeesValue } from "@ledgerhq/live-common/flows/send/utils/networkFeesDisplay";
import { InfoState } from "@shared/ui-info-state";
import { BottomSheetInfoGradient } from "LLM/components/BottomSheetGradient";
import { useSelector } from "~/context/hooks";
import { useLocale, useTranslation } from "~/context/Locale";
import { counterValueCurrencySelector } from "~/reducers/settings";
import type { AmountFooterRowProps } from "~/screens/SendFunds/utils/customSendFlow";

export function SendAmountFooterRow({
  account,
  transaction,
  status,
}: Readonly<AmountFooterRowProps>) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const calculateCountervalue = useCalculateCountervalueCallback({ to: counterValueCurrency });
  const infoBottomSheetRef = useBottomSheetRef();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const styles = useStyleSheet(
    theme => ({
      row: {
        alignItems: "center",
        paddingBottom: theme.spacings.s16,
      },
      infoTrigger: {
        flexDirection: "row",
        alignItems: "center",
        gap: theme.spacings.s4,
      },
      infoSheetContent: {
        paddingBottom: bottomInset,
      },
    }),
    [bottomInset],
  );

  const handleOpenInfo = useCallback(() => {
    infoBottomSheetRef.current?.present();
  }, [infoBottomSheetRef]);
  const handleCloseInfo = useCallback(() => {
    infoBottomSheetRef.current?.dismiss();
  }, [infoBottomSheetRef]);

  const tokenAccount = findSubAccountById(account, transaction.subAccountId ?? "");
  if (!tokenAccount || !status) return null;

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

  const label = t("xrp.send.issuerFee");

  return (
    <>
      <DescriptionItem size="sm" style={styles.row} testID="xrp-send-issuer-fee-row">
        <DescriptionItemLeading>
          <Pressable
            accessibilityRole="button"
            onPress={handleOpenInfo}
            style={styles.infoTrigger}
            testID="xrp-send-issuer-fee-info"
          >
            <DescriptionItemLabel>{label}</DescriptionItemLabel>
            <Information size={16} lx={{ color: "muted" }} />
          </Pressable>
        </DescriptionItemLeading>
        <DescriptionItemTrailing>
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
        </DescriptionItemTrailing>
      </DescriptionItem>
      <BottomSheet
        ref={infoBottomSheetRef}
        enableDynamicSizing
        snapPoints={null}
        backgroundComponent={BottomSheetInfoGradient}
      >
        <BottomSheetView style={styles.infoSheetContent}>
          <BottomSheetHeader density="compact" />
          <InfoState
            preset="info"
            size="hug"
            title={label}
            description={t("xrp.send.issuerFeeTooltip")}
            primaryCta={{ label: t("common.gotit"), onPress: handleCloseInfo }}
          />
        </BottomSheetView>
      </BottomSheet>
    </>
  );
}
