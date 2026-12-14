import React, { useRef, useState } from "react";
import type { NativeSyntheticEvent, TargetedEvent, TextInput } from "react-native";
import { SelectListSearch, useTheme } from "@ledgerhq/lumen-ui-rnative";
import { useBottomSheetKeyboardAwareInput } from "@shared/ui-queued-bottom-sheet/keyboard";

type FocusEvent = NativeSyntheticEvent<TargetedEvent>;

/** Search field of a select sheet, kept above the keyboard by the enclosing sheet. */
export function SettingsSelectSheetSearch({
  placeholder,
  testID,
}: Readonly<{ placeholder: string; testID?: string }>) {
  const { theme } = useTheme();
  const searchRef = useRef<TextInput>(null);
  const keyboardAwareProps = useBottomSheetKeyboardAwareInput(searchRef);
  // Lumen drops its own focus border once onFocus/onBlur are overridden, so it is drawn here.
  const [isFocused, setIsFocused] = useState(false);

  return (
    <SelectListSearch
      ref={searchRef}
      testID={testID}
      placeholder={placeholder}
      containerStyle={isFocused ? { borderColor: theme.colors.border.active } : undefined}
      onFocus={(event: FocusEvent) => {
        setIsFocused(true);
        keyboardAwareProps.onFocus(event);
      }}
      onBlur={(event: FocusEvent) => {
        setIsFocused(false);
        keyboardAwareProps.onBlur(event);
      }}
    />
  );
}
