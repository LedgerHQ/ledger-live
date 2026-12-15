import { useMemo } from "react";
import type { InfoStatePreset } from "@shared/ui-info-state";
import { useTranslation } from "@shared/i18n";

export function useInfoStateToolLabels() {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      intro: t("settings.debug.infoState.intro"),
      controls: t("settings.debug.infoState.controls"),
      sections: {
        preset: t("settings.debug.infoState.sections.preset"),
        size: t("settings.debug.infoState.sections.size"),
        visibility: t("settings.debug.infoState.sections.visibility"),
        copyStress: t("settings.debug.infoState.sections.copyStress"),
      },
      preset: (preset: InfoStatePreset) => t(`settings.debug.infoState.presets.${preset}`),
      visibility: {
        title: t("settings.debug.infoState.visibility.title"),
        description: t("settings.debug.infoState.visibility.description"),
        banner: t("settings.debug.infoState.visibility.banner"),
        primaryCta: t("settings.debug.infoState.visibility.primaryCta"),
        secondaryCta: t("settings.debug.infoState.visibility.secondaryCta"),
      },
      copyStress: {
        longTitle: t("settings.debug.infoState.copyStress.longTitle"),
        longDescription: t("settings.debug.infoState.copyStress.longDescription"),
      },
      toggle: (label: string, enabled: boolean) =>
        enabled
          ? t("settings.debug.infoState.toggle.on", { label })
          : t("settings.debug.infoState.toggle.off", { label }),
      openPreview: t("settings.debug.infoState.openPreview"),
      openCyclePreview: t("settings.debug.infoState.openCyclePreview"),
      preview: {
        title: (presetLabel: string) =>
          t("settings.debug.infoState.preview.title", { preset: presetLabel }),
        description: t("settings.debug.infoState.preview.description"),
        longTitle: t("settings.debug.infoState.preview.longTitle"),
        longDescription: t("settings.debug.infoState.preview.longDescription"),
        banner: {
          title: t("settings.debug.infoState.preview.banner.title"),
          description: t("settings.debug.infoState.preview.banner.description"),
        },
        primaryCta: t("settings.debug.infoState.preview.primaryCta"),
        secondaryCta: t("settings.debug.infoState.preview.secondaryCta"),
      },
      cycle: {
        title: (presetLabel: string) =>
          t("settings.debug.infoState.cycle.title", { preset: presetLabel }),
        description: t("settings.debug.infoState.cycle.description"),
        next: (presetLabel: string) =>
          t("settings.debug.infoState.cycle.next", { preset: presetLabel }),
      },
    }),
    [t],
  );
}
