import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { DeviceFlowFailure } from "@ledgerhq/live-dmk-shared";
import type { AgentIntentId, AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import { swapProviderPluginAppName } from "@features/platform-agent-intent/swap";
import {
  AGENT_INTENT_SIGN_DEVICE_CONNECTION_PARAMS,
  type AgentIntentSignIntentJobState,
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
import { AgentIntentSignIntentComponentLWM } from "../../deviceIntents/agentIntentSign/componentLWM";
import { useAgentIntentSwapPreparation } from "./useAgentIntentSwapPreparation";

type Props = Readonly<{
  intentId: AgentIntentId;
  target: AgentIntentSigningTarget;
  swap: AgentIntentSwapOperation | undefined;
  isOpen: boolean;
  onOpened: () => void;
  onJobStateChanged: (jobState: AgentIntentSignIntentJobState) => void;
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
  swap,
  isOpen,
  onOpened,
  onJobStateChanged,
  onFinish,
  onInitializationFailed,
  onCancel,
  onDismissed,
}: Props) {
  const prepareSwap = useAgentIntentSwapPreparation(swap, target.account);
  const pluginAppName = swap && swapProviderPluginAppName(swap.provider);
  const { deviceInitializationInput, intent, onIntentJobComplete, onUserCancel } =
    useAgentIntentSignOrchestration({
      intentId,
      derivationPath: target.derivationPath,
      signer: target.signer,
      platformDefinition: agentIntentSignIntentLWMDefinition,
      buildDeviceInitializationInput: () =>
        buildDeviceInitializationInput({
          appRequest: pluginAppName
            ? { account: target.account, dependencies: [{ appName: pluginAppName }] }
            : { account: target.account },
          flow: swap ? FlowName.swap : FlowName.send,
        }),
      prepareSwap,
      onFinish,
      onInitializationFailed,
      onCancel,
    });

  const lastJobStateRef = useRef<AgentIntentSignIntentJobState | undefined>(undefined);
  const [finishedJobState, setFinishedJobState] = useState<AgentIntentSignIntentJobState>();
  const onIntentJobStateChanged = useCallback(
    (jobState: AgentIntentSignIntentJobState) => {
      lastJobStateRef.current = jobState;
      onJobStateChanged(jobState);
    },
    [onJobStateChanged],
  );
  const onJobComplete = useCallback(() => {
    setFinishedJobState(lastJobStateRef.current);
    onIntentJobComplete();
  }, [onIntentJobComplete]);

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
        enabled={!finishedJobState}
        isRequestingToBeOpened={isOpen}
        onDeviceSheetDismissed={onDismissed}
        sourceFlow={swap ? "swap" : "send"}
        deviceConnectionParams={AGENT_INTENT_SIGN_DEVICE_CONNECTION_PARAMS}
        deviceInitializationInput={deviceInitializationInput}
        intent={intent}
        intentComponentExtraProps={{ intentId }}
        onExecutorStateChanged={noop}
        onIntentJobStateChanged={onIntentJobStateChanged}
        onIntentJobComplete={onJobComplete}
        cancelIntentRequestId={isOpen ? undefined : DRAWER_CLOSED_CANCEL_ID}
        onUserCancel={onUserCancel}
        contentWhileDisabled={
          finishedJobState && (
            <AgentIntentSignIntentComponentLWM
              jobState={finishedJobState}
              extraProps={{ intentId }}
              onClose={() => onUserCancel(null)}
            />
          )
        }
      />
    </View>
  );
}
