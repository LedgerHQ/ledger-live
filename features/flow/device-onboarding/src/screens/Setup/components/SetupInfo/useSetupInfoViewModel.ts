import { useState } from "react";
import { useOpenLink } from "@shared/linking";
import type { SetupInfoCard } from "../../../../types";
import type { InfoSheetIllustration, SetupInfoProps, SetupInfoViewProps } from "./types";
import { useSetupInfoCopy, type InfoSheetKind } from "../../../../copy/useSetupInfoCopy";
import { useDeviceOnboardingFlowPorts } from "../../../../hooks/DeviceOnboardingFlowPortsProvider";
import type { DeviceOnboardingFlowPorts } from "../../../../model/ports";

const sheetByCard = {
  setupChoice: "setupChoice",
  recoveryPhrase: "recoveryPhrase",
  restoreChoice: "restoreChoice",
  recoveryKey: "recoveryKey",
  restoreRecoveryKey: "recoveryKey",
} as const satisfies Record<SetupInfoCard, InfoSheetKind>;

const linkKeyBySheet = {
  setupChoice: "faq",
  recoveryPhrase: "recoveryPhrase",
  restoreChoice: "faq",
  recoveryKey: "faq",
} as const satisfies Record<InfoSheetKind, keyof DeviceOnboardingFlowPorts["setupInfoUrls"]>;

const illustrationBySheet: Partial<Record<InfoSheetKind, InfoSheetIllustration>> = {
  recoveryPhrase: { kind: "recoveryPhrase" },
  recoveryKey: { kind: "recoveryKey" },
};

export function useSetupInfoViewModel({
  card,
  suspendSheets,
  reportsRecoveryKey,
}: SetupInfoProps): SetupInfoViewProps {
  const copy = useSetupInfoCopy();
  const openLink = useOpenLink();
  const { setupInfoUrls } = useDeviceOnboardingFlowPorts();
  const [openedCard, setOpenedCard] = useState<SetupInfoCard | null>(null);
  const [shownCard, setShownCard] = useState(card);

  if (card !== shownCard) {
    setShownCard(card);
    setOpenedCard(null);
  }

  if (!card) return { infoCard: null, infoSheet: null };

  const sheet = sheetByCard[card];
  const cardTitle = copy.cardTitle(card);
  const sheetText = copy.sheetText(sheet, reportsRecoveryKey);

  return {
    infoCard: { title: cardTitle, onPress: () => setOpenedCard(card) },
    infoSheet: {
      ...sheetText,
      ariaLabel: sheetText.title ?? cardTitle,
      ...(illustrationBySheet[sheet] ? { illustration: illustrationBySheet[sheet] } : {}),
      isOpen: openedCard === card && !suspendSheets,
      onOpenLink: () => openLink(setupInfoUrls[linkKeyBySheet[sheet]]),
      onClose: () => {
        if (!suspendSheets) setOpenedCard(null);
      },
    },
  };
}
