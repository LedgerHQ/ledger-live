import React from "react";
import { TermsOfUseUpdateView } from "./TermsOfUseUpdateView";
import { useTermsOfUseUpdateViewModel } from "./useTermsOfUseUpdateViewModel";

export default function TermsOfUseUpdate() {
  return <TermsOfUseUpdateView {...useTermsOfUseUpdateViewModel()} />;
}
