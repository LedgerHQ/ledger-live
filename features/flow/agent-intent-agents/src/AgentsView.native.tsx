import React from "react";
import { Pressable, RefreshControl, ScrollView } from "react-native";
import type { AgentPubkey } from "@domain/entity-agent-intent";
import { Banner, Box, Button, IconButton, RadialGradient, Text } from "@ledgerhq/lumen-ui-rnative";
import { Copy } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";
import { AgentAvatar, ErrorState, LoadingState } from "@features/platform-agent-intent/native";
import type { AgentCardData, AgentsViewProps } from "./Agents.types";

function EmptyAgents({
  prompt,
  onCopyPrompt,
  onHowItWorks,
  isRefreshing,
  onRefresh,
}: Extract<AgentsViewProps, { status: "empty" }>) {
  const { t } = useTranslation();
  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      testID="agent-intent-empty"
    >
      <Box
        lx={{ flex: 1, alignItems: "center", justifyContent: "center", gap: "s16", padding: "s16" }}
      >
        <Box lx={{ alignItems: "center", gap: "s8" }}>
          <Text typography="heading5SemiBold" lx={{ color: "base", textAlign: "center" }}>
            {t("agentIntent.hub.empty.title")}
          </Text>
          <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
            {t("agentIntent.hub.empty.description")}
          </Text>
        </Box>
        <Box lx={{ width: "full", alignItems: "center", gap: "s4" }}>
          <Box
            lx={{
              width: "full",
              flexDirection: "row",
              alignItems: "center",
              gap: "s8",
              padding: "s16",
              borderRadius: "lg",
              backgroundColor: "mutedTransparent",
            }}
          >
            <Text
              typography="body2"
              lx={{ flex: 1, color: "base" }}
              testID="agent-intent-empty-prompt"
            >
              {prompt}
            </Text>
            <IconButton
              icon={Copy}
              size="sm"
              accessibilityLabel={t("agentIntent.hub.empty.copy")}
              onPress={onCopyPrompt}
              testID="agent-intent-copy-prompt"
            />
          </Box>
          <Text typography="body4" lx={{ color: "muted", textAlign: "center" }}>
            {t("agentIntent.hub.empty.copyHint")}
          </Text>
        </Box>
        <Button
          appearance="transparent"
          size="lg"
          onPress={onHowItWorks}
          testID="agent-intent-how-it-works"
        >
          {t("agentIntent.hub.empty.howItWorks")}
        </Button>
      </Box>
    </ScrollView>
  );
}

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
  isRefreshing,
  onRefresh,
}: Extract<AgentsViewProps, { status: "ready" }>) {
  const { t } = useTranslation();
  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 16 }}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      testID="agent-intent-agents"
    >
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

export function AgentsView(props: AgentsViewProps) {
  const { t } = useTranslation();
  switch (props.status) {
    case "loading":
      return <LoadingState />;
    case "error":
      return (
        <ErrorState description={t("agentIntent.error.description")} onRetry={props.onRetry} />
      );
    case "empty":
      return <EmptyAgents {...props} />;
    case "ready":
      return <AgentsList {...props} />;
  }
}
