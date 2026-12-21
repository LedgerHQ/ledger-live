import React from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import type {
  CustomFeeInputState,
  FeeAssetUiOption,
} from "@ledgerhq/live-common/flows/send/customFees/hooks/useCustomFeesViewModelCore";
import { SendFlowLayout } from "../../../components/SendFlowLayout";
import { CustomFeeInput } from "./CustomFeeInput";
import { DescriptionRow } from "./DescriptionRow";
import { FeeAssetSelector } from "./FeeAssetSelector";

type CustomFeesScreenViewProps = Readonly<{
  inputs: readonly CustomFeeInputState[];
  fiatLabel: string | null;
  fiatValue: string | null;
  isConfirmDisabled: boolean;
  onInputChange: (key: string, value: string) => void;
  onInputClear: (key: string) => void;
  onConfirm: () => void;
  hasCustomAssets: boolean;
  assetOptions: readonly FeeAssetUiOption[];
  selectedAssetId: string;
  onAssetChange: (id: string) => void;
  confirmLabel: string;
  suggestedLabel: string;
  payFeesInLabel: string;
}>;

export function CustomFeesScreenView({
  inputs,
  fiatLabel,
  fiatValue,
  isConfirmDisabled,
  onInputChange,
  onInputClear,
  onConfirm,
  hasCustomAssets,
  assetOptions,
  selectedAssetId,
  onAssetChange,
  confirmLabel,
  suggestedLabel,
  payFeesInLabel,
}: CustomFeesScreenViewProps) {
  const { bottom: bottomInset } = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoider}
      behavior="padding"
      keyboardVerticalOffset={-bottomInset}
    >
      <SendFlowLayout>
        <ScrollView
          style={styles.fields}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          testID="custom-fees-fields"
        >
          <Box lx={{ gap: "s24" }}>
            {hasCustomAssets && assetOptions.length > 0 && (
              <FeeAssetSelector
                options={assetOptions}
                selectedId={selectedAssetId}
                onChange={onAssetChange}
                payFeesInLabel={payFeesInLabel}
              />
            )}

            {inputs.map(input => (
              <CustomFeeInput
                key={input.key}
                input={input}
                suggestedLabel={suggestedLabel}
                onInputChange={onInputChange}
                onInputClear={onInputClear}
              />
            ))}

            {fiatLabel && <DescriptionRow label={fiatLabel} value={fiatValue ?? "—"} />}
          </Box>
        </ScrollView>

        <Button appearance="base" size="lg" onPress={onConfirm} disabled={isConfirmDisabled}>
          {confirmLabel}
        </Button>
      </SendFlowLayout>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoider: { flex: 1 },
  fields: { flex: 1 },
});
