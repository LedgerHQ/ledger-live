import React from "react";
import { Linking, Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Spinner,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { AGENT_INTENT_SIGN_DEVICE_CONNECTION_PARAMS } from "@features/platform-intent-agent-intent-sign";
import { InfoState, type InfoStateProps } from "@shared/ui-info-state";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { DeviceIntentExecutor } from "LLM/components/DeviceIntentExecutor";
import type { SignatureExtraProps } from "LLM/features/Send/screens/Signature/intents/signTransactionIntent/types";
import TranslatedError from "~/components/TranslatedError";
import { useTranslation } from "~/context/Locale";
import { urls } from "~/utils/urls";
import type {
  SwapApprovalSheet,
  SwapApprovalStage,
} from "../../screens/AgentIntentRequest/useAgentIntentSwapApproval";

type Translate = ReturnType<typeof useTranslation>["t"];

const SIGNATURE_EXTRA_PROPS: SignatureExtraProps = { sponsoredTransfer: false };

function openTokenApprovalsArticle() {
  void Linking.openURL(urls.tokenApprovals);
}

function TokenDetails({ name, contract }: Readonly<{ name?: string; contract: string }>) {
  return (
    <Box
      lx={{ gap: "s4", padding: "s12", borderRadius: "md", backgroundColor: "muted" }}
      testID="agent-intent-approval-token"
    >
      {name ? (
        <Text typography="body2SemiBold" lx={{ color: "base" }}>
          {name}
        </Text>
      ) : null}
      <Text typography="body3" lx={{ color: "muted" }}>
        {contract}
      </Text>
    </Box>
  );
}

function Pending() {
  return (
    <Box lx={{ alignItems: "center" }}>
      <Spinner size={32} />
    </Box>
  );
}

function withUnconfirmedNote(
  description: string,
  what: "approval" | "reset",
  hash: string | undefined,
  t: Translate,
): string {
  if (!hash) return description;
  const unconfirmedNote = t(`agentIntent.swap.approval.unconfirmed.${what}`, { hash });
  return `${description} ${unconfirmedNote}`;
}

function infoStateOf(stage: SwapApprovalStage, onClose: () => void, t: Translate): InfoStateProps {
  switch (stage.step) {
    case "offer":
      return {
        preset: "info",
        title: t("agentIntent.swap.approval.offer.title"),
        description: withUnconfirmedNote(
          t("agentIntent.swap.approval.offer.description", {
            provider: stage.provider,
            amount: stage.amount,
            ticker: stage.ticker,
          }),
          "approval",
          stage.unconfirmedHash,
          t,
        ),
        content: <TokenDetails {...stage.token} />,
        primaryCta: {
          label: t("agentIntent.swap.approval.offer.cta", { ticker: stage.ticker }),
          onPress: stage.onApprove,
          testID: "agent-intent-approval-approve",
        },
        secondaryCta: {
          label: t("agentIntent.swap.approval.learnMore"),
          onPress: openTokenApprovalsArticle,
        },
      };
    case "reset":
      return {
        preset: "info",
        title: t("agentIntent.swap.approval.reset.title", { ticker: stage.ticker }),
        description: withUnconfirmedNote(
          t("agentIntent.swap.approval.reset.description", {
            provider: stage.provider,
            ticker: stage.ticker,
          }),
          "reset",
          stage.unconfirmedHash,
          t,
        ),
        content: <TokenDetails {...stage.token} />,
        primaryCta: {
          label: t("agentIntent.swap.approval.reset.cta", { ticker: stage.ticker }),
          onPress: stage.onReset,
          testID: "agent-intent-approval-reset",
        },
      };
    case "waiting":
      return {
        preset: "text",
        title: t("agentIntent.swap.approval.waiting.title"),
        description: t(
          stage.resetting
            ? "agentIntent.swap.approval.waiting.reset"
            : "agentIntent.swap.approval.waiting.approval",
          { ticker: stage.ticker },
        ),
        content: <Pending />,
      };
    case "confirmed":
      return {
        preset: "success",
        title: t("agentIntent.swap.approval.confirmed.title"),
        description: t("agentIntent.swap.approval.confirmed.description", { ticker: stage.ticker }),
        primaryCta: {
          label: t("agentIntent.swap.approval.confirmed.cta"),
          onPress: stage.onReviewSwap,
          testID: "agent-intent-approval-review-swap",
        },
      };
    case "sending":
      return {
        preset: "text",
        title: t("agentIntent.swap.approval.sending"),
        content: <Pending />,
      };
    case "failed":
      return {
        preset: "error",
        title: <TranslatedError error={stage.error} field="title" />,
        description: <TranslatedError error={stage.error} field="description" />,
        primaryCta: { label: t("common.close"), onPress: onClose },
      };
  }
}

export function AgentIntentSwapApprovalSheet({ sheet }: Readonly<{ sheet: SwapApprovalSheet }>) {
  const { t } = useTranslation();
  const { height: windowHeight } = useWindowDimensions();
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();
  const maxDynamicContentSize = Platform.OS === "ios" ? "fullWithOffset" : windowHeight - topInset;
  const isSending = sheet.stage?.step === "sending";

  return (
    <>
      <QueuedBottomSheet
        isRequestingToBeOpened={sheet.isOpen}
        onClose={sheet.onClose}
        noCloseButton={isSending}
        preventBackdropClick={isSending}
        enableDynamicSizing
        maxDynamicContentSize={maxDynamicContentSize}
        contentHasBottomSpace
        testID="agent-intent-approval-sheet"
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingBottom: bottomInset + 24 }}
          showsVerticalScrollIndicator={false}
        >
          <BottomSheetHeader />
          {sheet.stage ? (
            <Box lx={{ paddingHorizontal: "s16" }}>
              <InfoState
                size="hug"
                testID={`agent-intent-approval-${sheet.stage.step}`}
                {...infoStateOf(sheet.stage, sheet.onClose, t)}
              />
            </Box>
          ) : null}
        </BottomSheetScrollView>
      </QueuedBottomSheet>
      {sheet.signing ? (
        <DeviceIntentExecutor
          enabled
          sourceFlow="swap"
          deviceConnectionParams={AGENT_INTENT_SIGN_DEVICE_CONNECTION_PARAMS}
          deviceInitializationInput={sheet.signing.deviceInitializationInput}
          intent={sheet.signing.intent}
          intentComponentExtraProps={SIGNATURE_EXTRA_PROPS}
          onIntentJobComplete={sheet.onIntentJobComplete}
          onUserCancel={sheet.onUserCancel}
        />
      ) : null}
    </>
  );
}
