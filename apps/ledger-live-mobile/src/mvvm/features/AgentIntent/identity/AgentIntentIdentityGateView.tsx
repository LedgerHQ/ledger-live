import React from "react";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { LoadingState } from "@features/platform-agent-intent/native";
import SafeAreaView from "~/components/SafeAreaView";
import type { AgentIntentIdentityGateStatus } from "./useAgentIntentIdentityGateViewModel";

type AgentIntentIdentityGateViewProps = Readonly<{
  status: Exclude<AgentIntentIdentityGateStatus, "open">;
  title: string;
  description: string;
  actionLabel: string;
  leaveLabel: string;
  onAction: () => void;
  onLeave?: () => void;
  deviceStep: React.ReactNode;
}>;

export function AgentIntentIdentityGateView({
  status,
  title,
  description,
  actionLabel,
  leaveLabel,
  onAction,
  onLeave,
  deviceStep,
}: AgentIntentIdentityGateViewProps) {
  return (
    <SafeAreaView isFlex testID="agent-intent-identity-gate">
      {status === "loading" ? (
        <LoadingState />
      ) : (
        <Box
          lx={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: "s16",
            padding: "s16",
          }}
          testID={`agent-intent-identity-${status}`}
        >
          <Box lx={{ alignItems: "center", gap: "s8" }}>
            <Text typography="heading5SemiBold" lx={{ color: "base", textAlign: "center" }}>
              {title}
            </Text>
            <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
              {description}
            </Text>
          </Box>
          <Button appearance="gray" size="lg" onPress={onAction}>
            {actionLabel}
          </Button>
          {onLeave ? (
            <Button appearance="no-background" size="lg" onPress={onLeave}>
              {leaveLabel}
            </Button>
          ) : null}
        </Box>
      )}
      {deviceStep}
    </SafeAreaView>
  );
}
