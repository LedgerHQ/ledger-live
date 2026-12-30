import React from "react";
import { BottomSheetHeader } from "@ledgerhq/lumen-ui-rnative";
import { Copy, LedgerDevices, LedgerLogo, Search } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";
import { InfoState, type InfoStateProps } from "@shared/ui-info-state";
import type { ExistingAgentsProps } from "./types";
import { AgentsSheet } from "../../components/AgentsSheet";

function InfoSheet({
  isOpen,
  onClose,
  info,
  testID,
}: Readonly<{ isOpen: boolean; onClose: () => void; info: InfoStateProps; testID: string }>) {
  return (
    <AgentsSheet isOpen={isOpen} onClose={onClose} testID={testID}>
      <BottomSheetHeader density="compact" />
      <InfoState {...info} />
    </AgentsSheet>
  );
}

export function ExistingAgentsSheets({
  isIntroOpen,
  isNoAgentsFoundOpen,
  onCloseIntro,
  onCloseNoAgentsFound,
  onConnectLedger,
  onCopyPrompt,
}: ExistingAgentsProps) {
  const { t } = useTranslation();
  return (
    <>
      <InfoSheet
        isOpen={isIntroOpen}
        onClose={onCloseIntro}
        testID="agent-intent-existing-agents-sheet"
        info={{
          preset: "spot",
          size: "hug",
          backgroundTone: "info",
          spotProps: { icon: LedgerDevices },
          title: t("agentIntent.hub.existingAgents.title"),
          description: t("agentIntent.hub.existingAgents.description"),
          primaryCta: {
            label: t("agentIntent.hub.existingAgents.connect"),
            icon: LedgerLogo,
            onPress: onConnectLedger,
            testID: "agent-intent-existing-agents-connect",
          },
          secondaryCta: {
            label: t("agentIntent.hub.existingAgents.notNow"),
            onPress: onCloseIntro,
            testID: "agent-intent-existing-agents-not-now",
          },
        }}
      />
      <InfoSheet
        isOpen={isNoAgentsFoundOpen}
        onClose={onCloseNoAgentsFound}
        testID="agent-intent-no-agents-found-sheet"
        info={{
          preset: "spot",
          size: "hug",
          backgroundTone: "info",
          spotProps: { icon: Search },
          title: t("agentIntent.hub.noAgentsFound.title"),
          description: t("agentIntent.hub.noAgentsFound.description"),
          primaryCta: {
            label: t("agentIntent.hub.empty.copy"),
            icon: Copy,
            onPress: onCopyPrompt,
            testID: "agent-intent-no-agents-found-copy",
          },
          secondaryCta: {
            label: t("agentIntent.hub.noAgentsFound.tryAnother"),
            onPress: onConnectLedger,
            testID: "agent-intent-no-agents-found-try-another",
          },
        }}
      />
    </>
  );
}
