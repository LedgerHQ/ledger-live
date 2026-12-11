import React from "react";
import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Button,
  Spinner,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { AGENT_INTENT_SIGN_DEVICE_CONNECTION_PARAMS } from "@features/platform-intent-agent-intent-sign";
import { InfoState, type InfoStateCta, type InfoStateProps } from "@shared/ui-info-state";
import { QueuedBottomSheet, useBottomSheetFooterInset } from "@shared/ui-queued-bottom-sheet";
import { DeviceIntentExecutor } from "LLM/components/DeviceIntentExecutor";
import type { SignatureExtraProps } from "LLM/features/Send/screens/Signature/intents/signTransactionIntent/types";
import TranslatedError from "~/components/TranslatedError";
import { useTranslation } from "~/context/Locale";
import type {
  SwapApprovalSheet,
  SwapApprovalStage,
} from "../../screens/AgentIntentRequest/useAgentIntentSwapApproval";

type Translate = ReturnType<typeof useTranslation>["t"];

const SIGNATURE_EXTRA_PROPS: SignatureExtraProps = { sponsoredTransfer: false };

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
          onPress: stage.onLearnMore,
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

function SheetActions({
  primaryCta,
  secondaryCta,
}: Readonly<Pick<InfoStateProps, "primaryCta" | "secondaryCta">>) {
  const actions: ReadonlyArray<[InfoStateCta | undefined, "base" | "gray"]> = [
    [primaryCta, "base"],
    [secondaryCta, "gray"],
  ];
  return (
    <Box lx={{ gap: "s16" }}>
      {actions.map(([cta, appearance]) =>
        cta ? (
          <Button
            key={appearance}
            appearance={appearance}
            size="lg"
            lx={{ width: "full" }}
            onPress={cta.onPress}
            disabled={cta.disabled}
            loading={cta.loading}
            icon={cta.icon}
            testID={cta.testID}
          >
            {cta.label}
          </Button>
        ) : null,
      )}
    </Box>
  );
}

function SheetContent({
  step,
  infoState,
}: Readonly<{
  step: SwapApprovalStage["step"] | undefined;
  infoState: InfoStateProps | undefined;
}>) {
  const { bottom: bottomInset } = useSafeAreaInsets();
  const footerInset = useBottomSheetFooterInset();
  const paddingBottom = footerInset > 0 ? footerInset : bottomInset + 24;

  return (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingBottom }}
      showsVerticalScrollIndicator={false}
    >
      <BottomSheetHeader />
      {step && infoState ? (
        <Box lx={{ paddingHorizontal: "s16" }}>
          <InfoState
            size="hug"
            testID={`agent-intent-approval-${step}`}
            {...infoState}
            primaryCta={undefined}
            secondaryCta={undefined}
          />
        </Box>
      ) : null}
    </BottomSheetScrollView>
  );
}

export function AgentIntentSwapApprovalSheet({ sheet }: Readonly<{ sheet: SwapApprovalSheet }>) {
  const { t } = useTranslation();
  const { height: windowHeight } = useWindowDimensions();
  const { top: topInset } = useSafeAreaInsets();
  const maxDynamicContentSize = Platform.OS === "ios" ? "fullWithOffset" : windowHeight - topInset;
  const isSending = sheet.stage?.step === "sending";
  const infoState = sheet.stage && infoStateOf(sheet.stage, sheet.onClose, t);
  const hasActions = infoState?.primaryCta !== undefined || infoState?.secondaryCta !== undefined;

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
        footer={
          hasActions ? (
            <SheetActions
              primaryCta={infoState?.primaryCta}
              secondaryCta={infoState?.secondaryCta}
            />
          ) : null
        }
        testID="agent-intent-approval-sheet"
      >
        <SheetContent step={sheet.stage?.step} infoState={infoState} />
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
