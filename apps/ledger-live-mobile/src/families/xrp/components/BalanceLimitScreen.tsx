import React, { useContext } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet } from "react-native";
import { HeaderHeightContext } from "@react-navigation/elements";
import type BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/types-live";
import { Box, Button, Text, TextInput } from "@ledgerhq/lumen-ui-rnative";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { useTranslation } from "~/context/Locale";
import { useBalanceLimitViewModel } from "./useBalanceLimitViewModel";

type Props = Readonly<{
  account: Account;
  token: TokenCurrency;
  limit: string;
  balance?: BigNumber;
  onConfirm: (limit: BigNumber) => void;
  trackCategory: string;
}>;

export default function BalanceLimitScreen({ trackCategory, ...input }: Props) {
  const { t } = useTranslation();
  const viewModel = useBalanceLimitViewModel(input);
  const balanceLimitLabel = t("xrp.tokenSettings.balanceLimit");
  const headerHeight = useContext(HeaderHeightContext) ?? 0;

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} isFlex>
      <KeyboardAvoidingView
        style={styles.keyboardAvoider}
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
      >
        <TrackScreen category={trackCategory} name="BalanceLimit" />
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, padding: 16, gap: 16 }}
          keyboardShouldPersistTaps="handled"
        >
          <Box lx={{ gap: "s8" }}>
            <TextInput
              label={balanceLimitLabel}
              value={viewModel.limitText}
              placeholder={viewModel.limitPlaceholder}
              onChangeText={viewModel.onChangeLimitText}
              suffix={
                <Text typography="body1" lx={{ color: "muted" }}>
                  {viewModel.token.ticker}
                </Text>
              }
              keyboardType="decimal-pad"
              status={viewModel.errorText ? "error" : undefined}
              helperText={viewModel.errorText}
              testID="xrp-limit-input"
            />
            {viewModel.errorDescription ? (
              <Text typography="body3" lx={{ color: "muted" }}>
                {viewModel.errorDescription}
              </Text>
            ) : null}
            {viewModel.warningText ? (
              <Text typography="body3" lx={{ color: "warning" }}>
                {viewModel.warningText}
              </Text>
            ) : null}
          </Box>
          <Box lx={{ alignItems: "flex-start" }}>
            <Button
              appearance="gray"
              size="sm"
              disabled={viewModel.isMaximum}
              onPress={viewModel.onSetMaximum}
              testID="xrp-limit-set-maximum"
            >
              {t("xrp.tokenSettings.setToMaximum")}
            </Button>
          </Box>
        </ScrollView>
        <Box lx={{ padding: "s16" }}>
          <Button
            appearance="base"
            size="lg"
            isFull
            loading={viewModel.isConfirmLoading}
            disabled={viewModel.isConfirmDisabled}
            onPress={viewModel.onConfirm}
            testID="xrp-limit-confirm"
          >
            {t("common.confirm")}
          </Button>
        </Box>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoider: { flex: 1 },
});
