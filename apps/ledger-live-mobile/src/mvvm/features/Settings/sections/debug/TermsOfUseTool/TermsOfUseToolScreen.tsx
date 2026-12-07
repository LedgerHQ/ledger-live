import React from "react";
import { TermsOfUseTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import CheckTermOfUseUpdate from "~/components/CheckTermOfUseUpdate";
import { useUnacceptGeneralTerms } from "~/logic/terms";

export function TermsOfUseToolScreen() {
  const onReset = useUnacceptGeneralTerms();
  return (
    <SettingsScrollView>
      <TermsOfUseTool onReset={onReset} termsOfUseUpdate={<CheckTermOfUseUpdate />} />
    </SettingsScrollView>
  );
}
