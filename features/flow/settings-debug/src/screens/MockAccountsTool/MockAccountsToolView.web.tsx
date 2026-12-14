import React, { Fragment } from "react";
import { Banner, Divider, NavBar, NavBarBackButton, NavBarTitle } from "@ledgerhq/lumen-ui-react";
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
    <div className="flex flex-col gap-24 p-8" data-testid={testID}>
      {header && (
        <NavBar>
          <NavBarBackButton aria-label={header.backLabel} onClick={header.onBack} />
          <NavBarTitle>{header.title}</NavBarTitle>
        </NavBar>
      )}
      <p className="px-8 pt-8 body-2 text-base">{description}</p>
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
      <div className="flex flex-col gap-20">
        {groups.map(({ id, title, rows }, index) => (
          <Fragment key={id}>
            {index > 0 && <Divider orientation="horizontal" />}
            <SettingsSection title={title} appearance="plain">
              {rows.map(({ id: rowId, ...row }) => (
                <SettingsRow key={rowId} {...row} />
              ))}
            </SettingsSection>
          </Fragment>
        ))}
      </div>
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
