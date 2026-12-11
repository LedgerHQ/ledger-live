import { useCallback, useState } from "react";
import { useCrashesToolLabels } from "../../copy/useCrashesToolLabels";
import type { CrashesToolProps } from "./CrashesTool.types";

export function useCrashesToolViewModel({ onJsCrash, renderHandledError }: CrashesToolProps) {
  const labels = useCrashesToolLabels();
  const [isUnhandledRendered, setIsUnhandledRendered] = useState(false);
  const [isHandledRendered, setIsHandledRendered] = useState(false);

  return {
    ...labels,
    onJsCrash,
    renderHandledError,
    isUnhandledRendered,
    isHandledRendered,
    onRenderUnhandled: useCallback(() => setIsUnhandledRendered(true), []),
    onRenderHandled: useCallback(() => setIsHandledRendered(true), []),
  };
}
