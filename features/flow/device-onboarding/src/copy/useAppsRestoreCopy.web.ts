import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { AppRestoreState } from "../logic/appRestoreItems";

export type AppsRestoreCopy = Readonly<{
  title: string;
  description: string;
  lockedTitle: string;
  lockedDescription: string;
  lockedCta: string;
  failedTitle: string;
  failedDescription: string;
  failedRetryCta: string;
  failedCancelCta: string;
  appName: (appName: string) => string;
  /** The state of an app the restore has not skipped. */
  stateLabel: Readonly<Record<Exclude<AppRestoreState, "skipped">, string>>;
  skipped: string;
}>;

export function useAppsRestoreCopy(productName: string): AppsRestoreCopy {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      title: t("onboardingAppInstall.default.title", { productName }),
      description: t("onboardingAppInstall.progress.progress"),
      lockedTitle: t("onboardingAppInstall.locked.title", { productName }),
      lockedDescription: t("onboardingAppInstall.locked.subtitle", { productName }),
      lockedCta: t("onboardingAppInstall.locked.installCTA"),
      failedTitle: t("onboardingAppInstall.cancelled.title", { productName }),
      failedDescription: t("onboardingAppInstall.cancelled.subtitle", { productName }),
      failedRetryCta: t("onboardingAppInstall.cancelled.installCTA"),
      failedCancelCta: t("onboardingAppInstall.cancelled.skipCTA"),
      appName: appName => t("onboardingAppInstall.progress.app", { appName }),
      stateLabel: {
        waiting: t("onboardingAppInstall.progress.queued"),
        installing: t("onboardingAppInstall.progress.installing"),
        done: t("onboardingAppInstall.progress.installed"),
      },
      skipped: t("onboardingAppInstall.progress.skipped", { productName }),
    }),
    [t, productName],
  );
}
