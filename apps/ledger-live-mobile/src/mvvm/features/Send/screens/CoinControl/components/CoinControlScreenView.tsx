import React, { useCallback } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { useKeyboardVisible } from "~/logic/keyboardVisible";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LedgerLogo } from "@ledgerhq/lumen-ui-rnative/symbols";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { NetworkFeesViewModel } from "../../../types";
import type { CoinControlDisplayData } from "@ledgerhq/live-common/bridge/descriptor/types";
import { AmountInput } from "./AmountInput";
import { CoinControlSummary } from "./CoinControlSummary";
import { StrategySelect } from "./StrategySelect";
import { UtxoSelector } from "./UtxoSelector";
import type { CoinControlChangeToReturnViewModel } from "@ledgerhq/live-common/flows/send/coinControl/hooks/useCoinControlScreenViewModelCore";
import { SendFlowLayout } from "../../../components/SendFlowLayout";

type StrategyOptionWithLabel = Readonly<{ value: number; label: string }>;

type CoinControlScreenViewProps = Readonly<{
  utxoDisplayData: CoinControlDisplayData | null;
  strategyOptionsWithLabels: readonly StrategyOptionWithLabel[];
  changeToReturn: CoinControlChangeToReturnViewModel;
  onSelectStrategy: (value: string) => void;
  amountValue: string | null;
  onAmountChange: (text: string) => void;
  amountError: string | undefined;
  strategyLabel: string;
  onInfoPress: () => void;
  coinToSendLabel: string;
  amountToSendLabel: string;
  networkFees: NetworkFeesViewModel;
  reviewLabel: string;
  reviewShowIcon: boolean;
  reviewDisabled: boolean;
  reviewLoading: boolean;
  onReview: () => void;
  onGetFunds: () => void;
  isCustomPickingStrategy: boolean;
  onToggleUtxoExclusion?: (rowKey: string) => void;
  hasAmount: boolean;
}>;

export function CoinControlScreenView({
  utxoDisplayData,
  strategyOptionsWithLabels,
  changeToReturn,
  onSelectStrategy,
  amountValue,
  onAmountChange,
  amountError,
  strategyLabel,
  onInfoPress,
  coinToSendLabel,
  amountToSendLabel,
  networkFees,
  reviewLabel,
  reviewShowIcon,
  reviewDisabled,
  reviewLoading,
  onReview,
  onGetFunds,
  isCustomPickingStrategy,
  onToggleUtxoExclusion,
  hasAmount,
}: CoinControlScreenViewProps) {
  const { bottom: bottomInset } = useSafeAreaInsets();
  const { isKeyboardVisible } = useKeyboardVisible({
    eventTiming: Platform.OS === "ios" ? "will" : "did",
  });
  const onReviewPress = reviewShowIcon ? onReview : onGetFunds;
  const handleReviewPress = useCallback(() => {
    Keyboard.dismiss();
    onReviewPress();
  }, [onReviewPress]);

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoider}
      behavior="padding"
      keyboardVerticalOffset={-bottomInset}
    >
      <SendFlowLayout>
        <ScrollView
          style={styles.fill}
          contentContainerStyle={isKeyboardVisible ? styles.growContent : styles.fill}
          scrollEnabled={isKeyboardVisible}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={false}
          testID="coin-control-scroll"
        >
          <ScrollView
            style={isKeyboardVisible ? styles.formAtContentHeight : styles.fill}
            scrollEnabled={!isKeyboardVisible}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="none"
            showsVerticalScrollIndicator={false}
            testID="coin-control-form"
          >
            <Box lx={{ marginHorizontal: "-s8", gap: "s16" }}>
              <StrategySelect
                value={utxoDisplayData?.pickingStrategyValue?.toString() ?? ""}
                options={strategyOptionsWithLabels}
                onValueChange={onSelectStrategy}
                strategyLabel={strategyLabel}
              />
              <AmountInput
                onAmountChange={onAmountChange}
                amount={amountValue}
                errorMessage={amountError}
                amountToSendLabel={amountToSendLabel}
              />
              <UtxoSelector
                utxoDisplayData={utxoDisplayData}
                coinToSendLabel={coinToSendLabel}
                isCustomPickingStrategy={isCustomPickingStrategy}
                onToggleUtxoExclusion={onToggleUtxoExclusion}
                onInfoPress={onInfoPress}
                hasAmount={hasAmount}
              />
            </Box>
          </ScrollView>
          <CoinControlSummary changeToReturn={changeToReturn} networkFees={networkFees} />
        </ScrollView>
        <Button
          appearance="base"
          size="lg"
          lx={{ marginTop: "s8", marginBottom: "s8" }}
          onPress={handleReviewPress}
          disabled={reviewDisabled}
          loading={reviewLoading}
          icon={reviewShowIcon ? LedgerLogo : undefined}
        >
          {reviewLoading ? "" : reviewLabel}
        </Button>
      </SendFlowLayout>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoider: { flex: 1 },
  fill: { flex: 1 },
  growContent: { flexGrow: 1 },
  formAtContentHeight: { flexGrow: 0, flexShrink: 0 },
});
