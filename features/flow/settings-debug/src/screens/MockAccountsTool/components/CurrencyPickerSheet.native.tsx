import React, { useRef } from "react";
import type { TextInput } from "react-native";
import CryptoIcon from "@ledgerhq/crypto-icons/native";
import {
  Box,
  BottomSheetHeader,
  BottomSheetScrollView,
  Button,
  Checkbox,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  SearchInput,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { QueuedBottomSheet, useBottomSheetFooterInset } from "@shared/ui-queued-bottom-sheet";
import { useBottomSheetKeyboardAwareInput } from "@shared/ui-queued-bottom-sheet/keyboard";
import { MOCK_ACCOUNTS_TOOL_TEST_IDS as TEST_IDS } from "../mockAccountsToolTestIds";
import type { MockAccountsPickerViewProps } from "../MockAccountsToolView.types";

type CurrencyPickerSheetProps = Readonly<{ picker: MockAccountsPickerViewProps }>;

/** The search stays above the list and Done stays pinned below it, so neither scrolls away. */
export function CurrencyPickerSheet({ picker }: CurrencyPickerSheetProps) {
  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={picker.isOpen}
      onClose={picker.onClose}
      snapPoints="fullWithOffset"
      testID={TEST_IDS.picker}
      footer={
        <Box lx={{ paddingHorizontal: "s16" }}>
          <Button
            appearance="base"
            size="lg"
            isFull
            onPress={picker.onClose}
            testID={TEST_IDS.pickerDone}
          >
            {picker.doneLabel}
          </Button>
        </Box>
      }
    >
      <CurrencyPickerContent picker={picker} />
    </QueuedBottomSheet>
  );
}

function CurrencyPickerContent({ picker }: CurrencyPickerSheetProps) {
  const footerInset = useBottomSheetFooterInset();
  const searchRef = useRef<TextInput>(null);
  const keyboardAwareSearch = useBottomSheetKeyboardAwareInput(searchRef);

  return (
    <>
      <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
        <BottomSheetHeader density="expanded" title={picker.title} />
        <SearchInput
          ref={searchRef}
          value={picker.query}
          placeholder={picker.searchPlaceholder}
          onChangeText={picker.onQueryChange}
          onFocus={keyboardAwareSearch.onFocus}
          onBlur={keyboardAwareSearch.onBlur}
          autoCorrect={false}
          autoCapitalize="none"
          testID={TEST_IDS.pickerSearch}
        />
      </Box>
      <BottomSheetScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}
      >
        <Box lx={{ paddingTop: "s12" }} style={{ paddingBottom: footerInset }}>
          {picker.currencies.length === 0 ? (
            <Box lx={{ paddingHorizontal: "s16" }}>
              <Text typography="body2" lx={{ color: "muted" }}>
                {picker.emptyLabel}
              </Text>
            </Box>
          ) : (
            <Box>
              {picker.currencies.map(currency => (
                <ListItem key={currency.id} onPress={currency.onToggle} testID={currency.testID}>
                  <ListItemLeading>
                    <Checkbox checked={currency.isSelected} onCheckedChange={currency.onToggle} />
                    <CryptoIcon ledgerId={currency.id} ticker={currency.ticker} size={40} />
                    <ListItemContent>
                      <ListItemTitle>{currency.name}</ListItemTitle>
                      <ListItemDescription>{currency.ticker}</ListItemDescription>
                    </ListItemContent>
                  </ListItemLeading>
                </ListItem>
              ))}
            </Box>
          )}
        </Box>
      </BottomSheetScrollView>
    </>
  );
}
