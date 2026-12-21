import React from "react";
import { Keyboard, KeyboardAvoidingView, Pressable, StyleSheet } from "react-native";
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
  return (
    <KeyboardAvoidingView style={styles.keyboardAvoider} behavior="padding">
      <SendFlowLayout>
        <Pressable style={{ flex: 1 }} onPress={Keyboard.dismiss} accessible={false}>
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

          <Box lx={{ flex: 1 }} />

          <Button appearance="base" size="lg" onPress={onConfirm} disabled={isConfirmDisabled}>
            {confirmLabel}
          </Button>
        </Pressable>
      </SendFlowLayout>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoider: { flex: 1 },
});
