import React, { useRef } from "react";
import type { TextInput as NativeTextInput } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { useBottomSheetKeyboardAwareInput } from "@shared/ui-queued-bottom-sheet/keyboard";
import type {
  CustomFeeInputState,
  FeeAssetUiOption,
} from "@ledgerhq/live-common/flows/send/customFees/hooks/useCustomFeesViewModelCore";
import { CustomFeeInput } from "LLM/features/Send/screens/CustomFees/components/CustomFeeInput";
import { DescriptionRow } from "LLM/features/Send/screens/CustomFees/components/DescriptionRow";
import { FeeAssetSelector } from "LLM/features/Send/screens/CustomFees/components/FeeAssetSelector";

type Props = Readonly<{
  inputs: readonly CustomFeeInputState[];
  fiatLabel: string | null;
  fiatValue: string | null;
  onInputChange: (key: string, value: string) => void;
  onInputClear: (key: string) => void;
  hasCustomAssets: boolean;
  assetOptions: readonly FeeAssetUiOption[];
  selectedAssetId: string;
  onAssetChange: (id: string) => void;
  suggestedLabel: string;
  payFeesInLabel: string;
}>;

type KeyboardAwareCustomFeeInputProps = Readonly<{
  input: CustomFeeInputState;
  suggestedLabel: string;
  onInputChange: (key: string, value: string) => void;
  onInputClear: (key: string) => void;
}>;

function KeyboardAwareCustomFeeInput({
  input,
  suggestedLabel,
  onInputChange,
  onInputClear,
}: KeyboardAwareCustomFeeInputProps) {
  const inputRef = useRef<NativeTextInput>(null);
  const keyboardAwareProps = useBottomSheetKeyboardAwareInput(inputRef);

  return (
    <CustomFeeInput
      input={input}
      suggestedLabel={suggestedLabel}
      onInputChange={onInputChange}
      onInputClear={onInputClear}
      inputRef={inputRef}
      textInputProps={{
        ...keyboardAwareProps,
        testID: `wallet-api-custom-fee-input-${input.key}`,
      }}
    />
  );
}

export function FeeSelectionCustomFeesView({
  inputs,
  fiatLabel,
  fiatValue,
  onInputChange,
  onInputClear,
  hasCustomAssets,
  assetOptions,
  selectedAssetId,
  onAssetChange,
  suggestedLabel,
  payFeesInLabel,
}: Props) {
  return (
    <Box lx={{ gap: "s24" }} testID="wallet-api-custom-fees">
      {hasCustomAssets && assetOptions.length > 0 ? (
        <FeeAssetSelector
          options={assetOptions}
          selectedId={selectedAssetId}
          onChange={onAssetChange}
          payFeesInLabel={payFeesInLabel}
        />
      ) : null}
      {inputs.map(input => (
        <KeyboardAwareCustomFeeInput
          key={input.key}
          input={input}
          suggestedLabel={suggestedLabel}
          onInputChange={onInputChange}
          onInputClear={onInputClear}
        />
      ))}
      {fiatLabel ? <DescriptionRow label={fiatLabel} value={fiatValue ?? "—"} /> : null}
    </Box>
  );
}
