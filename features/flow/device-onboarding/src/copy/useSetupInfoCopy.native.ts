import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { SetupInfoCard } from "../types";
import type { InfoSheetProps } from "../screens/Setup/components/SetupInfo/types";

export type InfoSheetKind =
  | "setupChoice"
  | "pin"
  | "recoveryPhrase"
  | "restoreChoice"
  | "recoveryKey";

type Translate = ReturnType<typeof useTranslation>["t"];

type InfoSheetText = Omit<InfoSheetProps, "isOpen" | "illustration" | "onOpenLink" | "onClose">;

function cardTitle(t: Translate, card: SetupInfoCard) {
  return t(`deviceOnboarding.setup.info.cards.${card}`);
}

function sheetText(t: Translate, sheet: InfoSheetKind, reportsRecoveryKey: boolean): InfoSheetText {
  const faqLabel = t("deviceOnboarding.setup.info.faq");
  switch (sheet) {
    case "setupChoice":
      return {
        title: t("deviceOnboarding.setup.info.setupChoice.title"),
        rows: [
          {
            title: t("deviceOnboarding.setup.info.setupChoice.newDevice.title"),
            description: t("deviceOnboarding.setup.info.setupChoice.newDevice.description"),
          },
          {
            title: t("deviceOnboarding.setup.info.setupChoice.restore.title"),
            description: t(
              reportsRecoveryKey
                ? "deviceOnboarding.setup.info.setupChoice.restore.description"
                : "deviceOnboarding.setup.info.setupChoice.restore.descriptionWithoutRecoveryKey",
            ),
          },
        ],
        paragraphs: [],
        linkLabel: faqLabel,
      };
    case "pin":
      return {
        title: t("deviceOnboarding.setup.info.pin.title"),
        rows: [],
        paragraphs: [
          t("deviceOnboarding.setup.info.pin.description"),
          t("deviceOnboarding.setup.info.pin.lostSigner"),
        ],
        linkLabel: faqLabel,
      };
    case "recoveryPhrase":
      return {
        title: t("deviceOnboarding.setup.info.recoveryPhrase.title"),
        rows: [],
        paragraphs: [t("deviceOnboarding.setup.info.recoveryPhrase.description")],
        linkLabel: faqLabel,
      };
    case "restoreChoice":
      return {
        rows: [
          {
            title: t("deviceOnboarding.setup.info.restoreChoice.recoveryPhrase.title"),
            description: t("deviceOnboarding.setup.info.restoreChoice.recoveryPhrase.description"),
          },
          ...(reportsRecoveryKey
            ? [
                {
                  title: t("deviceOnboarding.setup.info.restoreChoice.recoveryKey.title"),
                  description: t(
                    "deviceOnboarding.setup.info.restoreChoice.recoveryKey.description",
                  ),
                },
              ]
            : []),
          {
            title: t("deviceOnboarding.setup.info.restoreChoice.recover.title"),
            description: t("deviceOnboarding.setup.info.restoreChoice.recover.description"),
          },
        ],
        paragraphs: [],
        linkLabel: faqLabel,
      };
    case "recoveryKey":
      return {
        title: t("deviceOnboarding.setup.info.recoveryKey.title"),
        rows: [],
        paragraphs: [
          t("deviceOnboarding.setup.info.recoveryKey.description"),
          t("deviceOnboarding.setup.info.recoveryKey.inTheBox"),
        ],
        linkLabel: t("deviceOnboarding.setup.info.recoveryKey.learnHowToUse"),
      };
  }
}

export function useSetupInfoCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      cardTitle: (card: SetupInfoCard) => cardTitle(t, card),
      sheetText: (sheet: InfoSheetKind, reportsRecoveryKey: boolean) =>
        sheetText(t, sheet, reportsRecoveryKey),
    }),
    [t],
  );
}
