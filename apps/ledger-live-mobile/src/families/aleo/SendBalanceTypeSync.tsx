import React from "react";
import { Box, Button, Spinner, Spot, Text } from "@ledgerhq/lumen-ui-rnative";
import { DeleteCircleFill, InformationFill } from "@ledgerhq/lumen-ui-rnative/symbols";
import { isPrivateTransaction } from "@ledgerhq/live-common/families/aleo/utils";
import { useBottomSheetBackgroundTone } from "@shared/ui-queued-bottom-sheet";
import type {
  SendBalanceTypeSync,
  SendBalanceTypeSyncProps,
} from "LLM/features/Send/utils/familySendSlots";
import {
  useSendBalanceTypeSyncViewModel,
  type SendBalanceTypeSyncViewModel,
} from "./hooks/useSendBalanceTypeSyncViewModel";

const STATUS_STYLE = {
  error: { spot: { appearance: "error", icon: DeleteCircleFill }, tone: "error" },
  recordLimit: { spot: { appearance: "muted", icon: InformationFill }, tone: "info" },
} as const;

function SendBalanceTypeSyncView({
  viewModel,
}: Readonly<{ viewModel: SendBalanceTypeSyncViewModel }>) {
  const isSyncing = viewModel.status === "syncing";
  useBottomSheetBackgroundTone(isSyncing ? undefined : STATUS_STYLE[viewModel.status].tone);

  return (
    <Box
      lx={{ width: "full", paddingHorizontal: "s16" }}
      testID={`aleo-balance-type-sync-${viewModel.status}`}
    >
      <Box
        lx={{
          width: "full",
          alignItems: "center",
          gap: "s24",
          paddingTop: isSyncing ? "s48" : "s32",
          paddingBottom: "s48",
        }}
      >
        {isSyncing ? (
          <Spinner size={32} />
        ) : (
          <Spot {...STATUS_STYLE[viewModel.status].spot} size={72} />
        )}
        <Box lx={{ width: "full", gap: "s12", alignItems: "center" }}>
          <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
            {viewModel.title}
          </Text>
          <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
            {isSyncing ? viewModel.progressLabel : viewModel.description}
          </Text>
        </Box>
      </Box>
      {viewModel.status === "error" ? (
        <Box lx={{ width: "full", gap: "s16" }}>
          <Button appearance="base" size="lg" isFull onPress={viewModel.onRetry}>
            {viewModel.retryLabel}
          </Button>
          <Button appearance="gray" size="lg" isFull onPress={viewModel.onCancel}>
            {viewModel.cancelLabel}
          </Button>
        </Box>
      ) : null}
      {viewModel.status === "recordLimit" ? (
        <Button appearance="base" size="lg" isFull onPress={viewModel.onContinue}>
          {viewModel.continueLabel}
        </Button>
      ) : null}
    </Box>
  );
}

function PrivateSync(props: SendBalanceTypeSyncProps) {
  const viewModel = useSendBalanceTypeSyncViewModel(props);

  return <SendBalanceTypeSyncView viewModel={viewModel} />;
}

const aleoSendBalanceTypeSync: SendBalanceTypeSync = {
  isRequired: ({ transaction }) => {
    return transaction.family === "aleo" && isPrivateTransaction(transaction);
  },
  Component: PrivateSync,
};

export default aleoSendBalanceTypeSync;
