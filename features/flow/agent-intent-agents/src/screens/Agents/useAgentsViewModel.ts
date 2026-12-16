import { useCallback, useEffect, useMemo, useState } from "react";
import { useGetAgentProfilesQuery } from "@domain/api-agent-intent";
import type { AgentProfileRecord } from "@domain/entity-agent-intent";
import {
  parseAgentIconRef,
  agentSourceLabel,
  formatShortDate,
} from "@features/platform-agent-intent";
import type { AgentCardData, AgentsGuideCard, AgentsProps, AgentsViewProps } from "./types";
import { buildAgentSetupPrompt } from "../../agentSetupPrompt";

function toAgentCard({ agentPubkey, profile, createdAt }: AgentProfileRecord): AgentCardData {
  return {
    agentPubkey,
    name: profile.name,
    avatar: parseAgentIconRef(profile.iconRef),
    sourceLabel: agentSourceLabel(profile.source),
    activeSince: formatShortDate(createdAt),
  };
}

const byOldestFirst = (a: AgentProfileRecord, b: AgentProfileRecord) =>
  Date.parse(a.createdAt) - Date.parse(b.createdAt);

export function useAgentsViewModel({
  agentAppUrl,
  onOpenAgent,
  onCopyPrompt,
  onHowItWorks,
  onAddAgentAvailabilityChange,
  onClose,
}: AgentsProps): AgentsViewProps {
  const { data, isLoading, isFetching, refetch } = useGetAgentProfilesQuery();
  const [isPromptExpanded, setIsPromptExpanded] = useState(true);
  const [expandedGuideCard, setExpandedGuideCard] = useState<AgentsGuideCard>();
  const onTogglePrompt = useCallback(() => setIsPromptExpanded(isExpanded => !isExpanded), []);
  const onToggleGuideCard = useCallback(
    (card: AgentsGuideCard) =>
      setExpandedGuideCard(expanded => (expanded === card ? undefined : card)),
    [],
  );
  const agents = useMemo(
    () => (data ? [...data.profiles].sort(byOldestFirst).map(toAgentCard) : []),
    [data],
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    void refetch().finally(() => setIsRefreshing(false));
  }, [refetch]);
  const isEmpty = agents.length === 0 && data?.unreadable.length === 0;
  const hasLoaded = data !== undefined;

  useEffect(() => {
    onAddAgentAvailabilityChange(hasLoaded);
  }, [hasLoaded, onAddAgentAvailabilityChange]);

  if (isLoading || (isFetching && !data)) return { status: "loading" };
  if (!data) return { status: "error", onRetry: refetch, onClose };
  if (isEmpty) {
    const prompt = buildAgentSetupPrompt(agentAppUrl);
    return {
      status: "empty",
      prompt,
      isPromptExpanded,
      onTogglePrompt,
      onCopyPrompt: () => onCopyPrompt(prompt),
      onCopyExample: onCopyPrompt,
      onHowItWorks,
      expandedGuideCard,
      onToggleGuideCard,
      isRefreshing,
      onRefresh,
    };
  }
  return {
    status: "ready",
    agents,
    unreadableCount: data.unreadable.length,
    onOpenAgent,
    isRefreshing,
    onRefresh,
  };
}
