import React from "react";
import { Box, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import type { TrustchainSessionJobState } from "@features/platform-intent-wallet-sync";
import ModalLock from "~/components/ModalLock";
import { Trans } from "~/context/Locale";
import { LoadingContent } from "LLM/components/DeviceIntentExecutor/components/DeviceGenericStates/LoadingContent";
import { LedgerSyncJobStateContent } from "../../../WalletSync/deviceIntents/LedgerSyncJobStateLWM";
import {
  type TrustchainSessionActivity,
  type TrustchainSessionActivityStore,
  useTrustchainSessionActivity,
} from "./sessionActivity";

const TEST_ID = "agent-intent-device-step";

const ENROLLMENT_PROGRESS_TITLE_KEYS: Partial<Record<TrustchainSessionActivity, string>> = {
  "connecting-ledger-sync": "agentIntent.enrollment.deviceProgress.connectingLedgerSync",
  "connecting-agent-intent": "agentIntent.enrollment.deviceProgress.connectingAgentIntent",
  "registering-agent": "agentIntent.enrollment.deviceProgress.registeringAgent",
};

type TrustchainSessionComponentLWMProps = Readonly<{
  jobState: TrustchainSessionJobState | undefined;
  extraProps: undefined;
  onClose: () => void;
}>;

function isOnDevice(jobState: TrustchainSessionJobState | undefined): boolean {
  return (
    jobState === undefined ||
    jobState.type === "pending" ||
    jobState.type === "awaiting-device-confirmation" ||
    jobState.type === "processing"
  );
}

export function createTrustchainSessionComponentLWM(activityStore: TrustchainSessionActivityStore) {
  return function TrustchainSessionComponentLWM({
    jobState,
    onClose,
  }: TrustchainSessionComponentLWMProps) {
    const activity = useTrustchainSessionActivity(activityStore);
    const isWaitingForTheDevice = jobState?.type === "awaiting-device-confirmation";
    const showsActivity = isOnDevice(jobState) && !isWaitingForTheDevice;
    const showsRemovalProgress = showsActivity && activity === "removing-account-access";
    const enrollmentProgressTitleKey =
      showsActivity && activity ? ENROLLMENT_PROGRESS_TITLE_KEYS[activity] : undefined;

    return (
      <>
        {isOnDevice(jobState) ? <ModalLock /> : null}
        {showsRemovalProgress ? (
          <RemovingAccountAccess />
        ) : enrollmentProgressTitleKey ? (
          <LoadingContent
            title={<Trans i18nKey={enrollmentProgressTitleKey} />}
            testID={`${TEST_ID}-${activity}`}
          />
        ) : (
          <LedgerSyncJobStateContent jobState={jobState} onClose={onClose} testID={TEST_ID} />
        )}
      </>
    );
  };
}

function RemovingAccountAccess() {
  return (
    <Box lx={rootStyle} testID={`${TEST_ID}-removing-account-access`}>
      <Spinner size={32} />
      <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
        <Trans i18nKey="agentIntent.removal.accountAccessProgress.title" />
      </Text>
      <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
        <Trans i18nKey="agentIntent.removal.accountAccessProgress.description" />
      </Text>
    </Box>
  );
}

const rootStyle = {
  alignItems: "center",
  gap: "s16",
  paddingBottom: "s56",
  paddingTop: "s32",
  width: "full",
} as const;
