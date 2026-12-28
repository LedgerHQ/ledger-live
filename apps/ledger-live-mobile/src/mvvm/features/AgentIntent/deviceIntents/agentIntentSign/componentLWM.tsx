import React from "react";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { Box, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import { ExternalLink } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { AgentIntentId } from "@domain/entity-agent-intent";
import type {
  AgentIntentBroadcastOutcome,
  AgentIntentSignIntentJobState,
} from "@features/platform-intent-agent-intent-sign";
import { swapBlockReasonOf } from "@features/platform-agent-intent/swap";
import { InfoState } from "@shared/ui-info-state";
import { ContinueOnDevice } from "LLM/components/DeviceIntentExecutor";
import { Trans } from "~/context/Locale";
import ModalLock from "~/components/ModalLock";
import PreventNativeBack from "~/components/PreventNativeBack";
import TranslatedError from "~/components/TranslatedError";
import { useTransactionExplorer } from "./useTransactionExplorer";

export type AgentIntentSignExtraProps = Readonly<{ intentId: AgentIntentId }>;

type SubmittedJobState = Extract<AgentIntentSignIntentJobState, { type: "submitted" }>;

type Props = Readonly<{
  jobState: AgentIntentSignIntentJobState | undefined;
  extraProps: AgentIntentSignExtraProps;
  onClose: () => void;
}>;

function Progress({ i18nKey, testID }: Readonly<{ i18nKey: string; testID: string }>) {
  return (
    <Box lx={{ alignItems: "center", gap: "s16", paddingVertical: "s48" }} testID={testID}>
      <Spinner size={32} />
      <Text typography="body2" lx={{ color: "muted" }}>
        <Trans i18nKey={i18nKey} />
      </Text>
    </Box>
  );
}

function Locked({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <ModalLock />
      <PreventNativeBack />
      {children}
    </>
  );
}

export function AgentIntentSignIntentComponentLWM({ jobState, extraProps, onClose }: Props) {
  if (!jobState) return null;

  switch (jobState.type) {
    case "crafting":
      return <Progress i18nKey="agentIntent.sign.preparing" testID="agent-intent-sign-crafting" />;
    case "signing":
      return (
        <Locked>
          <ContinueOnDevice
            deviceModelId={dmkToLedgerDeviceIdMap[jobState.deviceModelId]}
            deviceName={jobState.deviceName}
            testID="agent-intent-sign-signing"
          />
        </Locked>
      );
    case "submitting":
      return (
        <Locked>
          <Progress i18nKey="agentIntent.sign.sending" testID="agent-intent-sign-sending" />
        </Locked>
      );
    case "broadcasting":
      return <Progress i18nKey="agentIntent.sign.sending" testID="agent-intent-sign-sending" />;
    case "submitted":
      return <Submitted jobState={jobState} intentId={extraProps.intentId} onClose={onClose} />;
    case "refused":
      return (
        <InfoState
          preset="info"
          size="hug"
          title={<Trans i18nKey="agentIntent.sign.refused.title" />}
          description={<Trans i18nKey="agentIntent.sign.refused.description" />}
          primaryCta={{ label: <Trans i18nKey="common.close" />, onPress: onClose }}
          secondaryCta={{ label: <Trans i18nKey="common.tryAgain" />, onPress: jobState.retry }}
          testID="agent-intent-sign-refused"
        />
      );
    case "error": {
      const swapBlockReason = swapBlockReasonOf(jobState.error);
      return (
        <InfoState
          preset="error"
          size="hug"
          title={
            swapBlockReason ? (
              <Trans i18nKey={`agentIntent.swap.block.${swapBlockReason}`} />
            ) : (
              <TranslatedError error={jobState.error} field="title" />
            )
          }
          description={
            swapBlockReason ? undefined : (
              <TranslatedError error={jobState.error} field="description" />
            )
          }
          primaryCta={{ label: <Trans i18nKey="common.close" />, onPress: onClose }}
          testID="agent-intent-sign-error"
        />
      );
    }
    default:
      return assertNever(jobState);
  }
}

type SubmittedProps = Readonly<{
  jobState: SubmittedJobState;
  intentId: AgentIntentId;
  onClose: () => void;
}>;

function Sent({ jobState, intentId, onClose }: SubmittedProps) {
  const onOpenExplorer = useTransactionExplorer(intentId, jobState.transactionId);
  const closeCta = { label: <Trans i18nKey="common.close" />, onPress: onClose };
  return (
    <InfoState
      preset="success"
      size="hug"
      title={<Trans i18nKey="send.validation.sent" />}
      description={<Trans i18nKey="send.validation.confirm" />}
      primaryCta={
        onOpenExplorer
          ? {
              label: <Trans i18nKey="agentIntent.request.viewInExplorer" />,
              onPress: onOpenExplorer,
              icon: ExternalLink,
            }
          : closeCta
      }
      secondaryCta={onOpenExplorer ? closeCta : undefined}
      testID="agent-intent-sign-sent"
    />
  );
}

function Submitted(props: SubmittedProps) {
  const { jobState, onClose } = props;
  const closeCta = { label: <Trans i18nKey="common.close" />, onPress: onClose };
  switch (jobState.outcome) {
    case "success":
      return <Sent {...props} />;
    case "pending":
      return (
        <InfoState
          preset="info"
          size="hug"
          title={<Trans i18nKey="agentIntent.sign.unconfirmed.title" />}
          description={<Trans i18nKey="agentIntent.sign.unconfirmed.description" />}
          primaryCta={closeCta}
          testID="agent-intent-sign-unconfirmed"
        />
      );
    case "failed":
      return (
        <InfoState
          preset="error"
          size="hug"
          title={<Trans i18nKey="agentIntent.sign.broadcastFailed" />}
          primaryCta={closeCta}
          testID="agent-intent-sign-broadcast-failed"
        />
      );
    default:
      return assertNever(jobState.outcome);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled Agent Intent sign state: ${JSON.stringify(value)}`);
}
