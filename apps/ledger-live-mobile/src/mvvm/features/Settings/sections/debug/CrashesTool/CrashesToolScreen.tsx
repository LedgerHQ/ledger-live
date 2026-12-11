import React from "react";
import { CrashesTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import GenericErrorView from "~/components/GenericErrorView";

function throwJsCrash(): never {
  throw new Error("DEBUG jsCrash");
}

export function CrashesToolScreen() {
  return (
    <SettingsScrollView>
      <CrashesTool
        onJsCrash={throwJsCrash}
        renderHandledError={error => <GenericErrorView error={error} />}
      />
    </SettingsScrollView>
  );
}
