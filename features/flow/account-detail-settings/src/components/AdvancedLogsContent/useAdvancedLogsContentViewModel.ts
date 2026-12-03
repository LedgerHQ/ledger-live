import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { copyToClipboard } from "@shared/clipboard";
import { useTranslation } from "@shared/i18n";
import { buildAdvancedLogs } from "../../logic/buildAdvancedLogs";
import type { AdvancedLogsContentProps, AdvancedLogsContentViewProps } from "./types";

const COPIED_FEEDBACK_DURATION_MS = 2000;

export function useAdvancedLogsContentViewModel({
  logs,
  onCopied,
  onEvent,
}: AdvancedLogsContentProps): AdvancedLogsContentViewProps {
  const { t } = useTranslation();
  const json = useMemo(() => buildAdvancedLogs(logs), [logs]);
  const [isCopied, setIsCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const onCopy = useCallback(async () => {
    onEvent?.("copyLogs");
    const copied = await copyToClipboard(json);
    onCopied?.(copied);
    if (!copied) return;
    clearTimeout(resetTimer.current);
    setIsCopied(true);
    resetTimer.current = setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_DURATION_MS);
  }, [json, onCopied, onEvent]);

  return {
    json,
    copyLabel: isCopied
      ? t("accountDetailSettings.advancedLogs.copied")
      : t("accountDetailSettings.advancedLogs.copy"),
    isCopied,
    onCopy,
  };
}
