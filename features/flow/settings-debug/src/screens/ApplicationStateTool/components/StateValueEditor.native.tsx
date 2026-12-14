import React, { useRef } from "react";
import type { TextInput as RNTextInput } from "react-native";
import { Banner, Box, TextInput } from "@ledgerhq/lumen-ui-rnative";
import { useBottomSheetKeyboardAwareInput } from "@shared/ui-queued-bottom-sheet/keyboard";

type StateValueEditorProps = Readonly<{
  warning: string;
  draft: string;
  onDraftChange: (text: string) => void;
}>;

export function StateValueEditor({ warning, draft, onDraftChange }: StateValueEditorProps) {
  const inputRef = useRef<RNTextInput>(null);
  const inputProps = useBottomSheetKeyboardAwareInput(inputRef);

  return (
    <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
      <Banner appearance="error" title={warning} />
      <TextInput
        ref={inputRef}
        {...inputProps}
        value={draft}
        onChangeText={onDraftChange}
        autoFocus
        autoCorrect={false}
        selectTextOnFocus
        submitBehavior="blurAndSubmit"
      />
    </Box>
  );
}
