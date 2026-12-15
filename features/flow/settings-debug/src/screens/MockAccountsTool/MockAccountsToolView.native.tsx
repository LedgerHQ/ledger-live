import React from "react";
import { Banner, Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { SettingsConfirmSheet, SettingsRow, SettingsSection } from "@features/flow-settings";
import { CurrencyPickerSheet } from "./components/CurrencyPickerSheet";
import { MOCK_ACCOUNTS_TOOL_TEST_IDS as TEST_IDS } from "./mockAccountsToolTestIds";
import type { MockAccountsToolViewProps } from "./MockAccountsToolView.types";

export function MockAccountsToolView({
  description,
  result,
  groups,
  picker,
  confirm,
  testID,
}: MockAccountsToolViewProps) {
  return (
    <Box lx={{ gap: "s24", paddingHorizontal: "s8" }} testID={testID}>
      <Box lx={{ paddingHorizontal: "s8" }}>
        <Text typography="body2" lx={{ color: "base" }}>
          {description}
        </Text>
      </Box>
      {result && (
        <Banner
          appearance={result.appearance}
          title={result.message}
          onClose={result.onDismiss}
          testID={TEST_IDS.result}
        />
      )}
      {groups.map(({ id, title, rows }) => (
        <SettingsSection key={id} title={title}>
          {rows.map(({ id: rowId, ...row }) =>
            row.trailing?.type === "button" ? (
              <Box
                key={rowId}
                lx={{ gap: "s12", paddingHorizontal: "s8", paddingVertical: "s8" }}
                testID={row.testID}
              >
                <Box lx={{ gap: "s4" }}>
                  <Text typography="body2SemiBold" lx={{ color: "base" }}>
                    {row.title}
                  </Text>
                  {row.description ? (
                    <Text typography="body3" lx={{ color: "muted" }}>
                      {row.description}
                    </Text>
                  ) : null}
                </Box>
                <Button
                  appearance="gray"
                  size="sm"
                  isFull
                  onPress={row.trailing.onSelect}
                  disabled={row.disabled}
                >
                  {row.trailing.label}
                </Button>
              </Box>
            ) : (
              <SettingsRow key={rowId} {...row} />
            ),
          )}
        </SettingsSection>
      ))}
      <CurrencyPickerSheet picker={picker} />
      <SettingsConfirmSheet
        isOpen={confirm.isOpen}
        tone="destructive"
        labels={confirm.labels}
        isConfirming={confirm.isConfirming}
        onConfirm={confirm.onConfirm}
        onCancel={confirm.onCancel}
        testID={TEST_IDS.confirm}
        confirmTestID={TEST_IDS.confirmGenerate}
        cancelTestID={TEST_IDS.confirmCancel}
      />
    </Box>
  );
}
