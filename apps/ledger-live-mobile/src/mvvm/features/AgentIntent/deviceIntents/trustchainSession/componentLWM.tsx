import React, { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { Box, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import type { TrustchainSessionJobState } from "@features/platform-intent-wallet-sync";
import ModalLock from "~/components/ModalLock";
import { Trans } from "~/context/Locale";
import { LedgerSyncJobStateContent } from "../../../WalletSync/deviceIntents/LedgerSyncJobStateLWM";
import {
  type TrustchainSessionActivityStore,
  useTrustchainSessionActivity,
} from "./sessionActivity";

const TEST_ID = "agent-intent-device-step";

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
    const [tallestHeight, setTallestHeight] = useState(0);
    const keepTallestHeight = (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout;
      setTallestHeight(current => Math.max(current, height));
    };
    const isWaitingForTheDevice = jobState?.type === "awaiting-device-confirmation";
    const showsRemovalProgress =
      activity === "removing-account-access" && isOnDevice(jobState) && !isWaitingForTheDevice;

    return (
      <>
        {isOnDevice(jobState) ? <ModalLock /> : null}
        <View
          style={{ minHeight: tallestHeight, justifyContent: "center" }}
          onLayout={keepTallestHeight}
          testID={`${TEST_ID}-content`}
        >
          {showsRemovalProgress ? (
            <RemovingAccountAccess />
          ) : (
            <LedgerSyncJobStateContent jobState={jobState} onClose={onClose} testID={TEST_ID} />
          )}
        </View>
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
