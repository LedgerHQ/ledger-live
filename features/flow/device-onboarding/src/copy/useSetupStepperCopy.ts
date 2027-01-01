import { useTranslation } from "@shared/i18n";
import type { SetupIndicator, SetupStage } from "../logic/toSetupStage";

function checksDescriptionKey(
  status: SetupIndicator,
  firmwareDeclined: boolean,
  firmwareUpToDate: boolean,
) {
  if (status !== "success") return "deviceOnboarding.setup.checks.description";
  if (firmwareDeclined) return "deviceOnboarding.setup.checks.notUpToDateDescription";
  return firmwareUpToDate
    ? "deviceOnboarding.setup.checks.successDescription"
    : "deviceOnboarding.setup.genuine.successDescription";
}

function genuineDescriptionKey(status: SetupIndicator) {
  return status === "success"
    ? "deviceOnboarding.setup.genuine.successDescription"
    : "deviceOnboarding.setup.genuine.description";
}

function osCheckDescriptionKey(status: SetupIndicator, firmwareDeclined: boolean) {
  if (status !== "success") return "deviceOnboarding.setup.osCheck.description";
  return firmwareDeclined ? "deviceOnboarding.setup.checks.notUpToDateDescription" : null;
}

function stageDescriptionKey(
  stage: SetupStage,
  status: SetupIndicator,
  firmwareDeclined: boolean,
  firmwareUpToDate: boolean,
) {
  switch (stage.kind) {
    case "checks":
      return checksDescriptionKey(status, firmwareDeclined, firmwareUpToDate);
    case "genuine":
      return genuineDescriptionKey(status);
    case "osCheck":
      return osCheckDescriptionKey(status, firmwareDeclined);
    case "naming":
      return "deviceOnboarding.setup.naming.description";
    case "pin":
      return "deviceOnboarding.setup.pin.description";
    case "security":
      return stage.detail === "recoveryKey"
        ? "deviceOnboarding.setup.security.recoveryKeyDescription"
        : "deviceOnboarding.setup.security.description";
    case "restore":
      return stage.detail === "recoveryPhrase"
        ? "deviceOnboarding.setup.restore.recoveryPhraseDescription"
        : null;
    case "setupChoice":
      return null;
  }
}

export function useSetupStepperCopy({
  stage,
  status,
  checksIdle,
  notGenuine,
  firmwareDeclined,
  firmwareUpToDate,
  productName,
}: Readonly<{
  stage: SetupStage;
  status: SetupIndicator;
  checksIdle: boolean;
  notGenuine: boolean;
  firmwareDeclined: boolean;
  firmwareUpToDate: boolean;
  productName: string;
}>): Readonly<{ title: string; description?: string }> {
  const { t } = useTranslation();
  const descriptionKey =
    checksIdle && notGenuine
      ? "earlySecurityCheck.genuineCheckNonGenuineDrawer.title"
      : stageDescriptionKey(stage, status, firmwareDeclined, firmwareUpToDate);

  return {
    title: t(`deviceOnboarding.setup.${stage.kind}.title`),
    ...(descriptionKey ? { description: t(descriptionKey, { productName }) } : {}),
  };
}
