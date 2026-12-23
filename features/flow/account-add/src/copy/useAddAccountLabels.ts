import { useTranslation } from "@shared/i18n";
import type { ScanNotice } from "../logic/addAccountPlan";

export type AddAccountNotice = ScanNotice | "completion-failed" | "add-failed";

export function useAddAccountLabels() {
  const { t } = useTranslation();
  return {
    scanning: t("addAccount.flow.scanning"),
    selecting: t("addAccount.flow.selecting"),
    found: (count: number) => t("addAccount.flow.found", { count }),
    continue: t("addAccount.flow.continue"),
    continueShareViewKey: (count: number) => t("addAccount.flow.continueShareViewKey", { count }),
    rescan: t("addAccount.flow.rescan"),
    back: t("addAccount.flow.back"),
    stop: t("addAccount.flow.stop"),
    used: t("addAccount.flow.used"),
    fresh: t("addAccount.flow.new"),
    nothingToAdd: t("addAccount.flow.nothingToAdd"),
    alreadyEmpty: t("addAccount.flow.alreadyEmpty"),
    regionRestricted: t("addAccount.flow.regionRestricted"),
    scanFailed: t("addAccount.flow.scanFailed"),
    scanServerError: t("addAccount.flow.scanServerError"),
    scanNetworkError: t("addAccount.flow.scanNetworkError"),
    scanUnsupportedDerivation: t("addAccount.flow.scanUnsupportedDerivation"),
    scanUnsupportedCurrency: t("addAccount.flow.scanUnsupportedCurrency"),
    completionFailed: t("addAccount.flow.completionFailed"),
    addFailed: t("addAccount.flow.addFailed"),
  };
}

export function addAccountNotice(
  notice: AddAccountNotice,
  labels: ReturnType<typeof useAddAccountLabels>,
): string {
  switch (notice) {
    case "nothing-to-add":
      return labels.nothingToAdd;
    case "already-empty":
      return labels.alreadyEmpty;
    case "region-restricted":
      return labels.regionRestricted;
    case "scan-failed":
      return labels.scanFailed;
    case "scan-server-error":
      return labels.scanServerError;
    case "scan-network-error":
      return labels.scanNetworkError;
    case "scan-unsupported-derivation":
      return labels.scanUnsupportedDerivation;
    case "scan-unsupported-currency":
      return labels.scanUnsupportedCurrency;
    case "completion-failed":
      return labels.completionFailed;
    case "add-failed":
      return labels.addFailed;
  }
}
