import React from "react";
import { TermsOfUseUpdateView } from "./TermsOfUseUpdateView";
import { useTermsOfUseUpdateViewModel } from "./useTermsOfUseUpdateViewModel";

export function TermsOfUseUpdate() {
  return <TermsOfUseUpdateView {...useTermsOfUseUpdateViewModel()} />;
}
