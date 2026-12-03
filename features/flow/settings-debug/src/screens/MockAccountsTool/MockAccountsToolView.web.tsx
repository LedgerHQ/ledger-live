import React from "react";
import { Banner, NavBar, NavBarBackButton, NavBarTitle } from "@ledgerhq/lumen-ui-react";
import { SettingsConfirmSheet, SettingsRow, SettingsSection } from "@features/flow-settings";
import { CurrencyPickerSheet } from "./components/CurrencyPickerSheet";
import { MOCK_ACCOUNTS_TOOL_TEST_IDS as TEST_IDS } from "./mockAccountsToolTestIds";
import type { MockAccountsToolViewProps } from "./MockAccountsToolView.types";

export function MockAccountsToolView({
  header,
  description,
  result,
  groups,
  picker,
  confirm,
  testID,
}: MockAccountsToolViewProps) {
  return (
    <div className="flex flex-col gap-24" data-testid={testID}>
      {header && (
        <NavBar>
          <NavBarBackButton aria-label={header.backLabel} onClick={header.onBack} />
          <NavBarTitle>{header.title}</NavBarTitle>
        </NavBar>
      )}
      <p className="body-2 text-muted">{description}</p>
      {result && (
        <Banner
          role={result.appearance === "error" ? "alert" : "status"}
          appearance={result.appearance}
          title={result.message}
          onClose={result.onDismiss}
          closeAriaLabel={result.closeLabel}
          data-testid={TEST_IDS.result}
        />
      )}
      {groups.map(({ id, title, rows }) => (
        <SettingsSection key={id} title={title}>
          {rows.map(({ id: rowId, ...row }) => (
            <SettingsRow key={rowId} {...row} />
          ))}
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
    </div>
  );
}
