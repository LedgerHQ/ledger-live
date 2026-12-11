import React from "react";
import type { TermsOfUseToolProps } from "./TermsOfUseTool.types";
import { TermsOfUseToolView } from "./TermsOfUseToolView";
import { useTermsOfUseToolViewModel } from "./useTermsOfUseToolViewModel";

export function TermsOfUseTool(props: TermsOfUseToolProps) {
  return <TermsOfUseToolView {...useTermsOfUseToolViewModel(props)} />;
}
