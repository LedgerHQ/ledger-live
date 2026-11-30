import { useCallback, useEffect, useRef, useState } from "react";
import { copyToClipboard } from "@shared/clipboard";
import { useSettingsDebugLabels } from "./copy/useSettingsDebugLabels";
import type { SettingsDebugProps, SettingsDebugViewProps } from "./SettingsDebug.types";

const COPIED_FEEDBACK_DURATION_MS = 2000;

export function useSettingsDebugViewModel({
  port,
  testID,
}: SettingsDebugProps): SettingsDebugViewProps {
  const { userId } = port.values;
  const labels = useSettingsDebugLabels();
  const [isCopied, setIsCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const copyUserId = useCallback(async () => {
    if (!(await copyToClipboard(userId.exportUserIdForAnalytics()))) return;
    clearTimeout(resetTimer.current);
    setIsCopied(true);
    resetTimer.current = setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_DURATION_MS);
  }, [userId]);

  const onSelectUserId = useCallback(() => {
    void copyUserId();
  }, [copyUserId]);

  return {
    testID,
    rows: [
      {
        id: "userId",
        title: labels.userId.title,
        description: isCopied ? labels.userId.copied : userId.exportUserIdForAnalytics(),
        onSelect: onSelectUserId,
        testID: "settings-debug-user-id",
      },
    ],
  };
}
