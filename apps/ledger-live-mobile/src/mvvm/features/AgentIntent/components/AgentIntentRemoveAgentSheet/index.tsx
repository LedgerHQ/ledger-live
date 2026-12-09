import React from "react";
import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Checkbox,
  Spinner,
} from "@ledgerhq/lumen-ui-rnative";
import { InfoState, type InfoStateProps } from "@shared/ui-info-state";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { useTranslation } from "~/context/Locale";
import type {
  AgentRemovalSheet,
  AgentRemovalStage,
} from "../../screens/AgentIntentAgent/useAgentIntentAgentRemoval";

type Translate = ReturnType<typeof useTranslation>["t"];

function Pending() {
  return (
    <Box lx={{ alignItems: "center" }}>
      <Spinner size={32} />
    </Box>
  );
}

function isPending(stage: AgentRemovalStage): boolean {
  return stage.step === "removing-access" || stage.step === "deleting-profile";
}

function infoStateOf(
  stage: AgentRemovalStage,
  name: string,
  onClose: () => void,
  t: Translate,
): InfoStateProps {
  const cancel = { label: t("common.cancel"), onPress: onClose };
  switch (stage.step) {
    case "access":
      return {
        preset: "info",
        title: t("agentIntent.removal.title", { name, step: 1 }),
        description: t("agentIntent.removal.access.description"),
        primaryCta: {
          label: t("agentIntent.removal.access.cta"),
          onPress: stage.onRemoveAccess,
          testID: "agent-intent-removal-remove-access",
        },
        secondaryCta: cancel,
      };
    case "account-access-unknown":
      return {
        preset: "info",
        title: t("agentIntent.removal.title", { name, step: 1 }),
        description: t("agentIntent.removal.accountAccessUnknown.description"),
        content: (
          <Checkbox
            checked={stage.confirmed}
            onCheckedChange={stage.onConfirmedChange}
            label={t("agentIntent.removal.accountAccessUnknown.confirm")}
            testID="agent-intent-removal-no-account-access"
          />
        ),
        primaryCta: {
          label: t("agentIntent.removal.access.cta"),
          onPress: stage.onRemoveAccess,
          disabled: !stage.confirmed,
          testID: "agent-intent-removal-remove-access",
        },
        secondaryCta: cancel,
      };
    case "removing-access":
      return {
        preset: "text",
        title: t("agentIntent.removal.removingAccess"),
        content: <Pending />,
      };
    case "access-failed":
      return {
        preset: "error",
        title: t("agentIntent.removal.failedTitle"),
        description: t("agentIntent.removal.accessFailed"),
        primaryCta: { label: t("common.retry"), onPress: stage.onRetry },
        secondaryCta: cancel,
      };
    case "finish":
      return {
        preset: "info",
        title: t("agentIntent.removal.title", { name, step: 2 }),
        description: t(
          stage.accountAccessRemoved
            ? "agentIntent.removal.finish.withAccountAccess"
            : "agentIntent.removal.finish.withoutAccountAccess",
        ),
        primaryCta: {
          label: t("agentIntent.removal.finish.cta"),
          onPress: stage.onFinish,
          testID: "agent-intent-removal-finish",
        },
        secondaryCta: cancel,
      };
    case "deleting-profile":
      return {
        preset: "text",
        title: t("agentIntent.removal.deletingProfile"),
        content: <Pending />,
      };
    case "profile-failed":
      return {
        preset: "error",
        title: t("agentIntent.removal.failedTitle"),
        description: t("agentIntent.removal.profileFailed"),
        primaryCta: { label: t("common.retry"), onPress: stage.onRetry },
        secondaryCta: cancel,
      };
  }
}

export function AgentIntentRemoveAgentSheet({ sheet }: Readonly<{ sheet: AgentRemovalSheet }>) {
  const { t } = useTranslation();
  const { height: windowHeight } = useWindowDimensions();
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();
  const maxDynamicContentSize = Platform.OS === "ios" ? "fullWithOffset" : windowHeight - topInset;
  const pending = isPending(sheet.stage);

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={sheet.isOpen}
      onClose={sheet.onClose}
      noCloseButton={pending}
      preventBackdropClick={pending}
      enableDynamicSizing
      maxDynamicContentSize={maxDynamicContentSize}
      contentHasBottomSpace
      testID="agent-intent-removal-sheet"
    >
      <BottomSheetScrollView
        contentContainerStyle={{ paddingBottom: bottomInset + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <BottomSheetHeader />
        <Box lx={{ paddingHorizontal: "s16" }}>
          <InfoState
            size="hug"
            testID={`agent-intent-removal-${sheet.stage.step}`}
            {...infoStateOf(sheet.stage, sheet.name, sheet.onClose, t)}
          />
        </Box>
      </BottomSheetScrollView>
    </QueuedBottomSheet>
  );
}
