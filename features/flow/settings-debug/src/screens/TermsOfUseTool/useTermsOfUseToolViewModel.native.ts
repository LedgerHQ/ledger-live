import { useEffect } from "react";
import { useTermsOfUseToolLabels } from "../../copy/useTermsOfUseToolLabels";
import type { TermsOfUseToolProps } from "./TermsOfUseTool.types";

export function useTermsOfUseToolViewModel({ onReset, termsOfUseUpdate }: TermsOfUseToolProps) {
  const labels = useTermsOfUseToolLabels();

  useEffect(() => {
    onReset();
  }, [onReset]);

  return { ...labels, onReset, termsOfUseUpdate };
}
