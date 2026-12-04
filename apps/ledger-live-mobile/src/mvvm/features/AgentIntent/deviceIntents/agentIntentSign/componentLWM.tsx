import React from "react";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { Box, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import type { AgentIntentSignIntentJobState } from "@features/platform-intent-agent-intent-sign";
import { InfoState } from "@shared/ui-info-state";
import { ContinueOnDevice } from "LLM/components/DeviceIntentExecutor";
import { Trans } from "~/context/Locale";
import ModalLock from "~/components/ModalLock";
import PreventNativeBack from "~/components/PreventNativeBack";
import TranslatedError from "~/components/TranslatedError";

type Props = Readonly<{
  jobState: AgentIntentSignIntentJobState | undefined;
  extraProps: undefined;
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

export function AgentIntentSignIntentComponentLWM({ jobState, onClose }: Props) {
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
    case "submitted":
      if (jobState.outcome === "failed") {
        return (
          <InfoState
            preset="error"
            size="hug"
            title={<Trans i18nKey="agentIntent.sign.broadcastFailed" />}
            primaryCta={{ label: <Trans i18nKey="common.close" />, onPress: onClose }}
            testID="agent-intent-sign-broadcast-failed"
          />
        );
      }
      return (
        <Locked>
          <Progress i18nKey="agentIntent.sign.sending" testID="agent-intent-sign-sending" />
        </Locked>
      );
    case "submitting":
      return (
        <Locked>
          <Progress i18nKey="agentIntent.sign.sending" testID="agent-intent-sign-sending" />
        </Locked>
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

function assertNever(value: never): never {
  throw new Error(`Unhandled Agent Intent sign state: ${JSON.stringify(value)}`);
}
