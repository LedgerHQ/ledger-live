import React from "react";
import { TermsOfUseTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";
import { TermsOfUseUpdate } from "LLM/features/TermsOfUseUpdate";
import { useUnacceptGeneralTerms } from "~/logic/terms";

export function TermsOfUseToolScreen() {
  const onReset = useUnacceptGeneralTerms();
  return (
    <SettingsScrollView>
      <TermsOfUseTool onReset={onReset} termsOfUseUpdate={<TermsOfUseUpdate />} />
    </SettingsScrollView>
  );
}
