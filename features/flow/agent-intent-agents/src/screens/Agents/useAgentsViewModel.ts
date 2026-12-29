import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { useGetAgentProfilesQuery } from "@domain/api-agent-intent";
import type { AgentProfileRecord } from "@domain/entity-agent-intent";
import {
  parseAgentIconRef,
  agentSourceLabel,
  formatShortDate,
} from "@features/platform-agent-intent";
import type { AgentCardData, AgentsGuideCard, AgentsProps, AgentsViewProps } from "./types";
import { buildAgentSetupPrompt } from "../../agentSetupPrompt";
import { useExistingAgents } from "./useExistingAgents";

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

function useAgentsPage({
  canListAgents,
  isLoadingIdentity,
  onConnectLedger,
  agentAppUrl,
  onOpenAgent,
  onCopyPrompt,
  onHowItWorks,
  onClose,
}: Omit<AgentsProps, "onStatusChange" | "headerHeight">): AgentsViewProps {
  // `data` would still hold the previous Ledger's agents while those of the next one load.
  const {
    currentData: data,
    isLoading,
    isFetching,
    refetch,
  } = useGetAgentProfilesQuery(undefined, { skip: !canListAgents });
  const [isPromptExpanded, setIsPromptExpanded] = useState(false);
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
    if (!canListAgents) return;
    setIsRefreshing(true);
    void refetch().finally(() => setIsRefreshing(false));
  }, [canListAgents, refetch]);
  const isEmpty = agents.length === 0 && data?.unreadable.length === 0;
  const prompt = useMemo(() => buildAgentSetupPrompt(agentAppUrl), [agentAppUrl]);
  const onCopySetupPrompt = useCallback(() => onCopyPrompt(prompt), [onCopyPrompt, prompt]);
  const { failure, onRetry, onCloseFailure, ...existingAgents } = useExistingAgents({
    onConnectLedger,
    canListAgents,
    hasAgents: canListAgents && data !== undefined && !isEmpty,
    hasNoAgents: canListAgents && isEmpty,
    onCopyPrompt: onCopySetupPrompt,
  });

  if (isLoadingIdentity) return { status: "loading" };
  if (failure) {
    return {
      status: "error",
      reason: failure,
      onRetry,
      onClose: onCloseFailure,
    };
  }
  if (canListAgents) {
    if (isLoading || (isFetching && !data)) return { status: "loading" };
    if (!data) return { status: "error", reason: "failed", onRetry: refetch, onClose };
  }
  if (!data || isEmpty) {
    return {
      status: "empty",
      prompt,
      isPromptExpanded,
      onTogglePrompt,
      onCopyPrompt: onCopySetupPrompt,
      onHowItWorks,
      expandedGuideCard,
      onToggleGuideCard,
      existingAgents,
      isRefreshing,
      onRefresh,
    };
  }
  return { status: "ready", agents, unreadableCount: data.unreadable.length, onOpenAgent };
}

export function useAgentsViewModel({
  onStatusChange,
  ...props
}: Omit<AgentsProps, "headerHeight">): AgentsViewProps {
  const page = useAgentsPage(props);
  useLayoutEffect(() => {
    onStatusChange(page.status);
  }, [page.status, onStatusChange]);
  return page;
}
