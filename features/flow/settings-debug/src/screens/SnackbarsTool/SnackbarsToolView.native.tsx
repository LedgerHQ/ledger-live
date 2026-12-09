import React from "react";
import { Box, Button, TextInput } from "@ledgerhq/lumen-ui-rnative";
import type { useSnackbarsToolViewModel } from "./useSnackbarsToolViewModel";

export function SnackbarsToolView({
  inputLabel,
  pushIncrementedId,
  pushSameId,
  text,
  onTextChange,
  onPushIncrementedId,
  onPushSameId,
}: Readonly<ReturnType<typeof useSnackbarsToolViewModel>>) {
  return (
    <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
      <TextInput label={inputLabel} value={text} maxLength={100} onChangeText={onTextChange} />
      <Box lx={{ gap: "s8" }}>
        <Button appearance="base" isFull onPress={onPushIncrementedId}>
          {pushIncrementedId}
        </Button>
        <Button appearance="base" isFull onPress={onPushSameId}>
          {pushSameId}
        </Button>
      </Box>
    </Box>
  );
}
