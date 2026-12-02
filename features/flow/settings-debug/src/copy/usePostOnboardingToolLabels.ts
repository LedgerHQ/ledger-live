import { useCallback, useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type {
  PostOnboardingToolDevice,
  PostOnboardingToolRecoverState,
} from "../model/postOnboardingToolVocabulary";

export type PostOnboardingToolLabels = Readonly<{
  title: string;
  back: string;
  groups: Readonly<{ start: string; onboardingDate: string; hub: string; recover: string }>;
  start: (
    device: PostOnboardingToolDevice,
    mock: boolean,
  ) => Readonly<{ title: string; description: string }>;
  startButton: string;
  onboardingDate: Readonly<{
    setTitle: string;
    current: (date: string | null) => string;
    setButton: string;
    resetTitle: string;
    resetDescription: string;
    resetButton: string;
  }>;
  openHub: Readonly<{ title: string; description: string }>;
  recover: (
    state: PostOnboardingToolRecoverState,
  ) => Readonly<{ title: string; description: string }>;
  recoverButton: string;
}>;

export function usePostOnboardingToolLabels(): PostOnboardingToolLabels {
  const { t } = useTranslation();
  const start = useCallback(
    (device: PostOnboardingToolDevice, mock: boolean) => {
      const name = t(`settings.debug.postOnboarding.devices.${device}`);
      return mock
        ? {
            title: t("settings.debug.postOnboarding.start.mockTitle", { device: name }),
            description: t("settings.debug.postOnboarding.start.mockDescription", { device: name }),
          }
        : {
            title: t("settings.debug.postOnboarding.start.title", { device: name }),
            description: t("settings.debug.postOnboarding.start.description", { device: name }),
          };
    },
    [t],
  );
  const recover = useCallback(
    (state: PostOnboardingToolRecoverState) => ({
      title: t(`settings.debug.postOnboarding.recover.${state}.title`),
      description: t(`settings.debug.postOnboarding.recover.${state}.description`),
    }),
    [t],
  );
  return useMemo(
    () => ({
      title: t("settings.debug.entries.postOnboarding"),
      back: t("settings.debug.back"),
      groups: {
        start: t("settings.debug.postOnboarding.groups.start"),
        onboardingDate: t("settings.debug.postOnboarding.groups.onboardingDate"),
        hub: t("settings.debug.postOnboarding.groups.hub"),
        recover: t("settings.debug.postOnboarding.groups.recover"),
      },
      start,
      startButton: t("settings.debug.postOnboarding.start.button"),
      onboardingDate: {
        setTitle: t("settings.debug.postOnboarding.onboardingDate.setTitle"),
        current: date =>
          t("settings.debug.postOnboarding.onboardingDate.current", {
            date: date ?? t("settings.debug.postOnboarding.onboardingDate.none"),
          }),
        setButton: t("settings.debug.postOnboarding.onboardingDate.setButton"),
        resetTitle: t("settings.debug.postOnboarding.onboardingDate.resetTitle"),
        resetDescription: t("settings.debug.postOnboarding.onboardingDate.resetDescription"),
        resetButton: t("settings.debug.postOnboarding.onboardingDate.resetButton"),
      },
      openHub: {
        title: t("settings.debug.postOnboarding.openHub.title"),
        description: t("settings.debug.postOnboarding.openHub.description"),
      },
      recover,
      recoverButton: t("settings.debug.postOnboarding.recover.button"),
    }),
    [t, start, recover],
  );
}
