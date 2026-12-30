import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import type { AgentPubkey } from "@domain/entity-agent-intent";
import { Banner, Box, RadialGradient, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import { AgentAvatar, ErrorState, LoadingState } from "@features/platform-agent-intent/native";
import type { AgentCardData, AgentsViewProps } from "./types";
import { AgentsEmptyView } from "./AgentsEmptyView";

const FILL = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;

const TILE_GRADIENTS = [
  { center: { x: 0.76, y: 1.2 }, color: "#D4A0FF", opacity: 0.2 },
  { center: { x: 1.04, y: 0.59 }, color: "#71E5D2", opacity: 0.1 },
] as const;

function AgentTile({
  agent: { agentPubkey, name, avatar, sourceLabel, activeSince },
  onOpenAgent,
}: Readonly<{
  agent: AgentCardData;
  onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
}>) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={() => onOpenAgent(agentPubkey, name)}
      accessibilityRole="button"
      testID={`agent-intent-agent-${agentPubkey}`}
    >
      <Box
        lx={{
          gap: "s16",
          padding: "s24",
          borderRadius: "lg",
          backgroundColor: "surface",
          overflow: "hidden",
        }}
      >
        {TILE_GRADIENTS.map(({ center, color, opacity }) => (
          <RadialGradient
            key={color}
            center={center}
            stops={[
              { color, offset: 0, opacity },
              { color, offset: 1, opacity: 0 },
            ]}
            style={FILL}
          />
        ))}
        <AgentAvatar avatar={avatar} size={48} />
        <Box lx={{ gap: "s4" }}>
          <Text typography="heading5SemiBold" lx={{ color: "base" }}>
            {name}
          </Text>
          <Text typography="body2" lx={{ color: "muted" }}>
            {t("agentIntent.hub.agentSubtitle", { source: sourceLabel, date: activeSince })}
          </Text>
        </Box>
      </Box>
    </Pressable>
  );
}

function AgentsList({
  agents,
  unreadableCount,
  onOpenAgent,
}: Extract<AgentsViewProps, { status: "ready" }>) {
  const { t } = useTranslation();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      {unreadableCount > 0 ? (
        <Banner
          appearance="warning"
          title={t("agentIntent.hub.unreadable", { count: unreadableCount })}
        />
      ) : null}
      {agents.map(agent => (
        <AgentTile key={agent.agentPubkey} agent={agent} onOpenAgent={onOpenAgent} />
      ))}
    </ScrollView>
  );
}

function AgentsState(props: Exclude<AgentsViewProps, { status: "empty" }>) {
  const { t } = useTranslation();
  switch (props.status) {
    case "loading":
      return <LoadingState />;
    case "error":
      return props.reason === "wrong-ledger" ? (
        <ErrorState
          title={t("walletSync.walletSyncActivated.synchronizedInstances.unsecuredError.title")}
          retryLabel={t("walletSync.walletSyncActivated.synchronizedInstances.unsecuredError.cta")}
          onRetry={props.onRetry}
          onClose={props.onClose}
        />
      ) : (
        <ErrorState
          description={t("agentIntent.error.description")}
          onRetry={props.onRetry}
          onClose={props.onClose}
        />
      );
    case "ready":
      return <AgentsList {...props} />;
  }
}

export function AgentsView(props: AgentsViewProps & Readonly<{ headerHeight: number }>) {
  if (props.status === "empty") return <AgentsEmptyView {...props} />;
  return (
    <View style={{ flex: 1, marginTop: props.headerHeight }} testID="agent-intent-agents-page">
      <AgentsState {...props} />
    </View>
  );
}
