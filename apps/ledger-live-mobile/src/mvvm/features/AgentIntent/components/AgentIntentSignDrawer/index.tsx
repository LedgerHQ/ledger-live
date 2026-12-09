import React, { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import type { DeviceFlowFailure } from "@ledgerhq/live-dmk-shared";
import type { AgentIntentId } from "@domain/entity-agent-intent";
import {
  AGENT_INTENT_SIGN_DEVICE_CONNECTION_PARAMS,
  type AgentIntentSignIntentResult,
} from "@features/platform-intent-agent-intent-sign";
import { useAgentIntentSignOrchestration } from "@features/platform-intent-agent-intent-sign/react";
import {
  buildDeviceInitializationInput,
  DeviceIntentExecutor,
} from "LLM/components/DeviceIntentExecutor";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import type { AgentIntentSigningTarget } from "../../screens/AgentIntentRequest/useAgentIntentSigningTarget";
import { agentIntentSignIntentLWMDefinition } from "../../deviceIntents/agentIntentSign/intentLWMDefinition";

type Props = Readonly<{
  intentId: AgentIntentId;
  target: AgentIntentSigningTarget;
  isOpen: boolean;
  onOpenExplorer: (() => void) | undefined;
  onOpened: () => void;
  onFinish: (result: AgentIntentSignIntentResult) => void;
  onInitializationFailed: () => void;
  onCancel: (closedFailure: DeviceFlowFailure | null) => void;
  onDismissed: () => void;
}>;

const noop = () => undefined;
const DRAWER_CLOSED_CANCEL_ID = "agent-intent-sign-drawer-closed";

export function AgentIntentSignDrawer({
  intentId,
  target,
  isOpen,
  onOpenExplorer,
  onOpened,
  onFinish,
  onInitializationFailed,
  onCancel,
  onDismissed,
}: Props) {
  const { deviceInitializationInput, intent, onIntentJobComplete, onUserCancel } =
    useAgentIntentSignOrchestration({
      intentId,
      derivationPath: target.derivationPath,
      signer: target.signer,
      platformDefinition: agentIntentSignIntentLWMDefinition,
      buildDeviceInitializationInput: () =>
        buildDeviceInitializationInput({
          appRequest: { account: target.account },
          flow: FlowName.send,
        }),
      onFinish,
      onInitializationFailed,
      onCancel,
    });

  const hasOpenedRef = useRef(false);
  useEffect(() => {
    if (!deviceInitializationInput || hasOpenedRef.current) return;
    hasOpenedRef.current = true;
    onOpened();
  }, [deviceInitializationInput, onOpened]);

  if (!deviceInitializationInput) return null;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
      testID="agent-intent-sign-drawer"
    >
      <DeviceIntentExecutor
        enabled
        isRequestingToBeOpened={isOpen}
        onDeviceSheetDismissed={onDismissed}
        sourceFlow="send"
        deviceConnectionParams={AGENT_INTENT_SIGN_DEVICE_CONNECTION_PARAMS}
        deviceInitializationInput={deviceInitializationInput}
        intent={intent}
        intentComponentExtraProps={{ onOpenExplorer }}
        onExecutorStateChanged={noop}
        onIntentJobComplete={onIntentJobComplete}
        cancelIntentRequestId={isOpen ? undefined : DRAWER_CLOSED_CANCEL_ID}
        onUserCancel={onUserCancel}
      />
    </View>
  );
}
