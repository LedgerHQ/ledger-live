import React from "react";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import {
  Button,
  Checkbox,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  SearchInput,
} from "@ledgerhq/lumen-ui-react";
import { SettingsSheet } from "@features/flow-settings";
import { MOCK_ACCOUNTS_TOOL_TEST_IDS as TEST_IDS } from "../mockAccountsToolTestIds";
import type { MockAccountsPickerViewProps } from "../MockAccountsToolView.types";

type CurrencyPickerSheetProps = Readonly<{ picker: MockAccountsPickerViewProps }>;

export function CurrencyPickerSheet({ picker }: CurrencyPickerSheetProps) {
  return (
    <SettingsSheet
      isOpen={picker.isOpen}
      title={picker.title}
      onClose={picker.onClose}
      testID={TEST_IDS.picker}
    >
      <SearchInput
        value={picker.query}
        placeholder={picker.searchPlaceholder}
        aria-label={picker.searchPlaceholder}
        onChange={event => picker.onQueryChange(event.target.value)}
        data-testid={TEST_IDS.pickerSearch}
      />
      <div className="scrollbar-custom flex max-h-[400px] flex-col gap-4 overflow-y-auto">
        {picker.currencies.length === 0 ? (
          <span className="body-2 text-muted">{picker.emptyLabel}</span>
        ) : (
          picker.currencies.map(currency => (
            <ListItem
              key={currency.id}
              density="compact"
              className="shrink-0"
              aria-pressed={currency.isSelected}
              onClick={currency.onToggle}
              data-testid={currency.testID}
            >
              <ListItemLeading>
                <Checkbox checked={currency.isSelected} tabIndex={-1} aria-hidden />
                <CryptoIcon ledgerId={currency.id} ticker={currency.ticker} size={32} />
                <ListItemContent>
                  <ListItemTitle className="body-2-semi-bold">{currency.name}</ListItemTitle>
                  <ListItemDescription>{currency.ticker}</ListItemDescription>
                </ListItemContent>
              </ListItemLeading>
            </ListItem>
          ))
        )}
      </div>
      <Button appearance="base" isFull onClick={picker.onClose} data-testid={TEST_IDS.pickerDone}>
        {picker.doneLabel}
      </Button>
    </SettingsSheet>
  );
}
