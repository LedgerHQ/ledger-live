import { useState } from "react";
import { useOpenLink } from "@shared/linking";
import type { SetupInfoCard } from "../../../../types";
import type { InfoSheetIllustration, SetupInfoProps, SetupInfoViewProps } from "./types";
import { useSetupInfoCopy, type InfoSheetKind } from "../../../../copy/useSetupInfoCopy";
import { setupInfoUrls } from "./urls";
import secretRecoveryPhraseImage from "./assets/secret-recovery-phrase.webp";
import recoveryKeyImage from "./assets/recovery-key-card.webp";

const sheetByCard = {
  setupChoice: "setupChoice",
  pin: "pin",
  recoveryPhrase: "recoveryPhrase",
  restoreChoice: "restoreChoice",
  recoveryKey: "recoveryKey",
  restoreRecoveryKey: "recoveryKey",
} as const satisfies Record<SetupInfoCard, InfoSheetKind>;

const linkBySheet = {
  setupChoice: setupInfoUrls.faq,
  pin: setupInfoUrls.faq,
  recoveryPhrase: setupInfoUrls.recoveryPhrase,
  restoreChoice: setupInfoUrls.faq,
  recoveryKey: setupInfoUrls.faq,
} as const satisfies Record<InfoSheetKind, string>;

const illustrationBySheet: Partial<Record<InfoSheetKind, InfoSheetIllustration>> = {
  recoveryPhrase: { kind: "recoveryPhrase", source: secretRecoveryPhraseImage },
  recoveryKey: { kind: "recoveryKey", source: recoveryKeyImage },
};

export function useSetupInfoViewModel({
  card,
  suspendSheets,
  reportsRecoveryKey,
}: SetupInfoProps): SetupInfoViewProps {
  const copy = useSetupInfoCopy();
  const openLink = useOpenLink();
  const [openedCard, setOpenedCard] = useState<SetupInfoCard | null>(null);
  const [shownCard, setShownCard] = useState(card);

  if (card !== shownCard) {
    setShownCard(card);
    setOpenedCard(null);
  }

  if (!card) return { infoCard: null, infoSheet: null };

  const sheet = sheetByCard[card];

  return {
    infoCard: { title: copy.cardTitle(card), onPress: () => setOpenedCard(card) },
    infoSheet: {
      ...copy.sheetText(sheet, reportsRecoveryKey),
      ...(illustrationBySheet[sheet] ? { illustration: illustrationBySheet[sheet] } : {}),
      isOpen: openedCard === card && !suspendSheets,
      onOpenLink: () => openLink(linkBySheet[sheet]),
      onClose: () => {
        if (!suspendSheets) setOpenedCard(null);
      },
    },
  };
}
