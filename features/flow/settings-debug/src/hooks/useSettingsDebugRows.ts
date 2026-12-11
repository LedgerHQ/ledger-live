import { useCallback, useEffect, useRef, useState } from "react";
import type { SettingsRowProps } from "@features/flow-settings";
import { copyToClipboard } from "@shared/clipboard";
import { useSettingsDebugLabels } from "../copy/useSettingsDebugLabels";
import type { SettingsDebugRowId } from "../model/debugVocabulary";
import type { SettingsDebugPort } from "../ports";
import { useEnvDebugRows } from "./useEnvDebugRows";

const COPIED_FEEDBACK_DURATION_MS = 2000;

export type SettingsDebugRowViewProps = Readonly<SettingsRowProps & { id: SettingsDebugRowId }>;

export function useSettingsDebugRows(
  port: SettingsDebugPort,
): readonly SettingsDebugRowViewProps[] {
  const {
    userId,
    jsEngine,
    analyticsConsole,
    themeToggle,
    recoverDeeplinks,
    mockServerTransport,
    jsThreadMonitor,
    hideExperimentalHeader,
  } = port.values;
  const { resetOnboardingState, skipOnboarding } = port;
  const labels = useSettingsDebugLabels();
  const envRows = useEnvDebugRows(port, labels);
  const destructiveTag = { label: labels.destructiveTag, appearance: "warning" as const };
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

  const { setValue } = port;
  const onToggleAnalyticsConsole = useCallback(
    (value: boolean) => setValue({ key: "analyticsConsole", value }),
    [setValue],
  );
  const onToggleThemeToggle = useCallback(
    (value: boolean) => setValue({ key: "themeToggle", value }),
    [setValue],
  );

  const onToggleRecoverDeeplinks = useCallback(
    (value: boolean) => setValue({ key: "recoverDeeplinks", value }),
    [setValue],
  );

  const onToggleMockServerTransport = useCallback(
    (value: boolean) => setValue({ key: "mockServerTransport", value }),
    [setValue],
  );

  const onToggleJsThreadMonitor = useCallback(
    (value: boolean) => setValue({ key: "jsThreadMonitor", value }),
    [setValue],
  );

  const onToggleHideExperimentalHeader = useCallback(
    (value: boolean) => setValue({ key: "hideExperimentalHeader", value }),
    [setValue],
  );

  return [
    {
      id: "userId",
      title: labels.userId.title,
      description: isCopied ? labels.userId.copied : userId.exportUserIdForAnalytics(),
      onSelect: onSelectUserId,
      testID: "settings-debug-user-id",
    },
    ...(jsEngine
      ? [
          {
            id: "jsEngine" as const,
            title: labels.jsEngine,
            trailing: { type: "value" as const, text: jsEngine },
            testID: "settings-debug-js-engine",
          },
        ]
      : []),
    ...(resetOnboardingState
      ? [
          {
            id: "resetOnboardingState" as const,
            title: labels.resetOnboardingState.title,
            description: labels.resetOnboardingState.description,
            tag: destructiveTag,
            onSelect: resetOnboardingState,
            testID: "settings-debug-reset-onboarding-state",
          },
        ]
      : []),
    ...(skipOnboarding
      ? [
          {
            id: "skipOnboarding" as const,
            title: labels.skipOnboarding.title,
            description: labels.skipOnboarding.description,
            onSelect: skipOnboarding,
            testID: "settings-debug-skip-onboarding",
          },
        ]
      : []),
    {
      id: "analyticsConsole",
      title: labels.analyticsConsole.title,
      description: labels.analyticsConsole.description,
      trailing: { type: "toggle", value: analyticsConsole, onToggle: onToggleAnalyticsConsole },
      testID: "settings-debug-analytics-console",
    },
    {
      id: "themeToggle",
      title: labels.themeToggle.title,
      description: labels.themeToggle.description,
      trailing: { type: "toggle", value: themeToggle, onToggle: onToggleThemeToggle },
      testID: "settings-debug-theme-toggle",
    },
    ...(recoverDeeplinks
      ? [
          {
            id: "recoverDeeplinks" as const,
            title: labels.recoverDeeplinks.title,
            description: labels.recoverDeeplinks.description(recoverDeeplinks.id),
            trailing: {
              type: "toggle" as const,
              value: recoverDeeplinks.isProd,
              onToggle: onToggleRecoverDeeplinks,
            },
            testID: "settings-debug-recover-deeplinks",
          },
        ]
      : []),
    ...envRows,
    ...(mockServerTransport === undefined
      ? []
      : [
          {
            id: "mockServerTransport" as const,
            title: labels.mockServerTransport.title,
            description: labels.mockServerTransport.description,
            trailing: {
              type: "toggle" as const,
              value: mockServerTransport,
              onToggle: onToggleMockServerTransport,
            },
            testID: "settings-debug-mock-server-transport",
          },
        ]),
    ...(jsThreadMonitor === undefined
      ? []
      : [
          {
            id: "jsThreadMonitor" as const,
            title: labels.jsThreadMonitor.title,
            description: labels.jsThreadMonitor.description,
            trailing: {
              type: "toggle" as const,
              value: jsThreadMonitor,
              onToggle: onToggleJsThreadMonitor,
            },
            testID: "settings-debug-js-thread-monitor",
          },
        ]),
    ...(hideExperimentalHeader === undefined
      ? []
      : [
          {
            id: "hideExperimentalHeader" as const,
            title: labels.hideExperimentalHeader.title,
            description: labels.hideExperimentalHeader.description,
            trailing: {
              type: "toggle" as const,
              value: hideExperimentalHeader,
              onToggle: onToggleHideExperimentalHeader,
            },
            testID: "settings-debug-hide-experimental-header",
          },
        ]),
    {
      id: "restoreSettings",
      title: labels.restoreSettings,
      tag: destructiveTag,
      onSelect: port.restoreSettings,
      testID: "settings-debug-restore-settings",
    },
    {
      id: "forgetDevices",
      title: labels.forgetDevices,
      tag: destructiveTag,
      onSelect: port.forgetDevices,
      testID: "settings-debug-forget-devices",
    },
  ];
}
