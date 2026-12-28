import React, { useEffect } from "react";
import { BackHandler } from "react-native";
import {
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Checkbox,
  Spinner,
} from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import { InfoState, type InfoStateProps } from "@shared/ui-info-state";
import { QueuedBottomSheet, useBottomSheetBottomInset } from "@shared/ui-queued-bottom-sheet";
import type { AgentRemovalSheetProps, AgentRemovalStage } from "./AgentRemoval.types";

const CONTENT_BOTTOM_SPACING = 24;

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
    case "access-rejected":
      return {
        preset: "info",
        title: t("agentIntent.removal.rejected.title"),
        description: t("agentIntent.removal.rejected.description"),
        primaryCta: { label: t("common.close"), onPress: onClose },
        secondaryCta: { label: t("common.tryAgain"), onPress: stage.onRetry },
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

function SheetContent({ testID, info }: Readonly<{ testID: string; info: InfoStateProps }>) {
  const bottomInset = useBottomSheetBottomInset();
  return (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingBottom: bottomInset + CONTENT_BOTTOM_SPACING }}
      showsVerticalScrollIndicator={false}
    >
      <BottomSheetHeader />
      <Box lx={{ paddingHorizontal: "s16" }}>
        <InfoState size="hug" testID={testID} {...info} />
      </Box>
    </BottomSheetScrollView>
  );
}

function useAndroidBackClosesSheet(isOpen: boolean, pending: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!pending) onClose();
      return true;
    });
    return () => subscription.remove();
  }, [isOpen, pending, onClose]);
}

export function AgentRemovalSheetView({ isOpen, name, stage, onClose }: AgentRemovalSheetProps) {
  const { t } = useTranslation();
  const pending = isPending(stage);
  const isDeviceStepShown = stage.step === "removing-access";
  useAndroidBackClosesSheet(isOpen, pending, onClose);

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen && !isDeviceStepShown}
      onClose={isDeviceStepShown ? undefined : onClose}
      noCloseButton={pending}
      preventBackdropClick={pending}
      enableDynamicSizing
      maxDynamicContentSize="fullWithOffset"
      contentHasBottomSpace
      testID="agent-intent-removal-sheet"
    >
      <SheetContent
        testID={`agent-intent-removal-${stage.step}`}
        info={infoStateOf(stage, name, onClose, t)}
      />
    </QueuedBottomSheet>
  );
}
