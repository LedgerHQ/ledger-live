import { useEffect, useMemo } from "react";
import { useGetAgentProfilesQuery } from "@domain/api-agent-intent";
import type { AgentProfileRecord } from "@domain/entity-agent-intent";
import { useTranslation } from "@shared/i18n";
import { parseAgentIconRef } from "../../logic/agentAvatar";
import { agentSourceLabel } from "../../logic/agentDisplay";
import type { AgentCardData, AgentsProps, AgentsViewProps } from "./Agents.types";

function toAgentCard(
  { agentPubkey, profile, createdAt }: AgentProfileRecord,
  formatDate: AgentsProps["formatDate"],
): AgentCardData {
  return {
    agentPubkey,
    name: profile.name,
    avatar: parseAgentIconRef(profile.iconRef),
    sourceLabel: agentSourceLabel(profile.source),
    activeSince: formatDate(new Date(createdAt)),
  };
}

export function useAgentsViewModel({
  formatDate,
  onOpenAgent,
  onCopyPrompt,
  onHowItWorks,
  onAddAgentAvailabilityChange,
}: AgentsProps): AgentsViewProps {
  const { t } = useTranslation();
  const { data, isLoading, refetch } = useGetAgentProfilesQuery();
  const agents = useMemo(
    () => data?.profiles.map(record => toAgentCard(record, formatDate)) ?? [],
    [data, formatDate],
  );
  const isEmpty = agents.length === 0 && data?.unreadable.length === 0;
  const hasList = data !== undefined && !isEmpty;

  useEffect(() => onAddAgentAvailabilityChange(hasList), [hasList, onAddAgentAvailabilityChange]);

  if (isLoading) return { status: "loading" };
  if (!data) return { status: "error", onRetry: refetch };
  if (isEmpty) {
    return {
      status: "empty",
      onCopyPrompt: () => onCopyPrompt(t("agentIntent.hub.empty.prompt")),
      onHowItWorks,
    };
  }
  return { status: "ready", agents, unreadableCount: data.unreadable.length, onOpenAgent };
}
