import React from "react";
import { SettingsSection, SettingsRow } from "@features/flow-settings";
import type { useCustomLockScreenToolViewModel } from "./useCustomLockScreenToolViewModel";

export function CustomLockScreenToolView({
  picker,
  tester,
  assetsTitle,
  assets,
}: ReturnType<typeof useCustomLockScreenToolViewModel>) {
  return (
    <>
      <SettingsSection>
        <SettingsRow {...picker} />
        <SettingsRow {...tester} />
      </SettingsSection>
      <SettingsSection title={assetsTitle}>{assets}</SettingsSection>
    </>
  );
}
