import React from "react";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";

export type HighFeeConfirmationViewProps = Readonly<{
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}>;

export function HighFeeConfirmationView({
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: HighFeeConfirmationViewProps) {
  return (
    <Box lx={{ gap: "s24" }} testID="wallet-api-high-fee-confirmation">
      <Text typography="body2" lx={{ color: "base" }}>
        {message}
      </Text>
      <Box lx={{ gap: "s12" }}>
        <Button
          appearance="base"
          size="lg"
          onPress={onConfirm}
          testID="wallet-api-high-fee-confirm"
        >
          {confirmLabel}
        </Button>
        <Button appearance="gray" size="lg" onPress={onCancel} testID="wallet-api-high-fee-cancel">
          {cancelLabel}
        </Button>
      </Box>
    </Box>
  );
}
