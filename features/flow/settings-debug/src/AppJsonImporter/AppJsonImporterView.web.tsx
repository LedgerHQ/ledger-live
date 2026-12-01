import React from "react";
import { File } from "@ledgerhq/lumen-ui-react/symbols";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { AppJsonImporterViewProps } from "./AppJsonImporter.types";

export function AppJsonImporterView({
  title,
  description,
  buttonLabel,
  isLoading,
  inputRef,
  onBrowse,
  onFileChange,
  testID,
}: AppJsonImporterViewProps) {
  return (
    <SettingsSection testID={testID}>
      <SettingsRow
        icon={<File size={24} />}
        title={title}
        description={description}
        trailing={{ type: "button", label: buttonLabel, onSelect: onBrowse }}
        testID={testID && `${testID}-row`}
      />
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        hidden
        disabled={isLoading}
        onChange={onFileChange}
        data-testid={testID && `${testID}-input`}
      />
    </SettingsSection>
  );
}
