import { useEffect, useMemo } from "react";
import {
  AGENT_INTENT_REFRESH_INTERVAL_MS,
  useGetAgentIntentStatsQuery,
  useGetAgentIntentsInfiniteQuery,
  useGetAgentProfileQuery,
} from "@domain/api-agent-intent";
import { AGENT_INTENT_PENDING_STATUSES } from "@domain/entity-agent-intent";
import { parseAgentIconRef } from "../../logic/agentAvatar";
import { agentName, agentSourceLabel, formatAgentId } from "../../logic/agentDisplay";
import { acceptedPercent, hasLowAcceptance } from "../../logic/agentStats";
import { summarizeIntent } from "../../logic/intentSummary";
import type { AgentDetailProps, AgentDetailViewProps, ProposalData } from "./AgentDetail.types";

const PENDING_STATUSES = [...AGENT_INTENT_PENDING_STATUSES];

export function useAgentDetailViewModel({
  agentPubkey,
  formatDate,
  onTitleChange,
  onOpenIntent,
  onOpenTips,
  onEditDescription,
  onViewHistory,
}: AgentDetailProps): AgentDetailViewProps {
  const profileQuery = useGetAgentProfileQuery(agentPubkey);
  const statsQuery = useGetAgentIntentStatsQuery({ agentPubkey });
  const intentsQuery = useGetAgentIntentsInfiniteQuery(
    { status: PENDING_STATUSES, agentPubkey },
    { pollingInterval: AGENT_INTENT_REFRESH_INTERVAL_MS },
  );

  const profile = profileQuery.data ?? undefined;
  const name = agentName(agentPubkey, profile);
  const isProfileSettled = !profileQuery.isLoading;
  useEffect(() => {
    if (isProfileSettled) onTitleChange(name);
  }, [isProfileSettled, name, onTitleChange]);

  const proposals = useMemo(
    () =>
      (intentsQuery.data?.pages ?? [])
        .flatMap(page => page.intents)
        .flatMap((record): ProposalData[] => {
          const summary = summarizeIntent(record);
          return summary.kind === "unknown" ? [] : [{ id: record.id, summary }];
        }),
    [intentsQuery.data],
  );

  if (profileQuery.isLoading || statsQuery.isLoading || intentsQuery.isLoading) {
    return { status: "loading" };
  }
  const stats = statsQuery.data;
  if (profileQuery.data === undefined || !stats || !intentsQuery.data) {
    return {
      status: "error",
      onRetry: () => {
        profileQuery.refetch();
        statsQuery.refetch();
        intentsQuery.refetch();
      },
    };
  }

  return {
    status: "ready",
    agentPubkey,
    name,
    avatar: parseAgentIconRef(profile?.profile.iconRef),
    agentId: formatAgentId(agentPubkey),
    verifiedSince: profile ? formatDate(new Date(profile.createdAt)) : undefined,
    source: profile
      ? { id: profile.profile.source, label: agentSourceLabel(profile.profile.source) }
      : undefined,
    description: profile?.profile.description,
    stats: {
      total: stats.total,
      approved: stats.approved,
      rejected: stats.rejected,
      acceptedPercent: acceptedPercent(stats),
    },
    showTips: hasLowAcceptance(stats),
    proposals,
    onOpenIntent,
    onOpenTips,
    onEditDescription,
    onViewHistory,
  };
}
