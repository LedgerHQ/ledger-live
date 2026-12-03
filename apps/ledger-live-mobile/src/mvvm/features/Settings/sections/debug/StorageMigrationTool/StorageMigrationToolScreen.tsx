import React, { useState } from "react";
import { copyToClipboard } from "@shared/clipboard";
import { StorageMigrationTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import storage from "LLM/storage";
import { rejectWithError } from "LLM/utils/rejectWithError";
import { redactPrivateValues } from "~/screens/Settings/Debug/Debugging/shareableStorage";

export function StorageMigrationToolScreen() {
  const [storageState, setStorageState] = useState(() => ({ ...storage.getState() }));
  const refresh = () => setStorageState({ ...storage.getState() });

  return (
    <SettingsScrollView>
      <StorageMigrationTool
        storageType={storageState.storageType}
        numberOfReadErrors={storageState.numberOfReadErrors}
        migrationStatus={storageState.migrationStatus}
        onMigrate={async () => {
          await storage.migrate();
          refresh();
        }}
        onReset={async () => {
          await storage.resetMigration();
          refresh();
        }}
        onCopy={async () => copyToClipboard(redactPrivateValues(await storage.stringify()))}
        onTriggerError={() => {
          const error = new Error("Debug Storage Error");
          storage.incrementNumberOfErrorsDebug(error);
          refresh();
          return rejectWithError({ e: error, extraData: { itsforTesting: "test" } });
        }}
      />
    </SettingsScrollView>
  );
}
