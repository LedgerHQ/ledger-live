import React from "react";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { Box, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import { ExternalLink } from "@ledgerhq/lumen-ui-rnative/symbols";
import type {
  AgentIntentBroadcastOutcome,
  AgentIntentSignIntentJobState,
} from "@features/platform-intent-agent-intent-sign";
import { InfoState } from "@shared/ui-info-state";
import { ContinueOnDevice } from "LLM/components/DeviceIntentExecutor";
import { Trans } from "~/context/Locale";
import ModalLock from "~/components/ModalLock";
import PreventNativeBack from "~/components/PreventNativeBack";
import TranslatedError from "~/components/TranslatedError";

export type AgentIntentSignExtraProps = Readonly<{
  onOpenExplorer: (() => void) | undefined;
}>;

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
      return (
        <Submitted
          outcome={jobState.outcome}
          onOpenExplorer={extraProps.onOpenExplorer}
          onClose={onClose}
        />
      );
    case "refused":
      return (
        <InfoState
          preset="error"
          size="hug"
          title={<Trans i18nKey="agentIntent.sign.refused" />}
          primaryCta={{ label: <Trans i18nKey="common.close" />, onPress: onClose }}
          testID="agent-intent-sign-refused"
        />
      );
    case "error":
      return (
        <InfoState
          preset="error"
          size="hug"
          title={<TranslatedError error={jobState.error} field="title" />}
          description={<TranslatedError error={jobState.error} field="description" />}
          primaryCta={{ label: <Trans i18nKey="common.close" />, onPress: onClose }}
          testID="agent-intent-sign-error"
        />
      );
    default:
      return assertNever(jobState);
  }
}

function Submitted({
  outcome,
  onOpenExplorer,
  onClose,
}: Readonly<{
  outcome: AgentIntentBroadcastOutcome;
  onOpenExplorer: (() => void) | undefined;
  onClose: () => void;
}>) {
  const closeCta = { label: <Trans i18nKey="common.close" />, onPress: onClose };
  switch (outcome) {
    case "success":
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
      return assertNever(outcome);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled Agent Intent sign state: ${JSON.stringify(value)}`);
}
