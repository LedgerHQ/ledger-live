import { useEffect } from "react";
import {
  AGENT_INTENT_REFRESH_INTERVAL_MS,
  useGetAgentIntentStatsQuery,
  useGetAgentIntentsInfiniteQuery,
  useGetAgentProfileQuery,
} from "@domain/api-agent-intent";
import { AGENT_INTENT_PENDING_STATUSES } from "@domain/entity-agent-intent";
import {
  parseAgentIconRef,
  agentName,
  agentSourceLabel,
  formatAgentId,
  formatNumericDate,
} from "@features/platform-agent-intent";
import { acceptedPercent, hasHistory } from "./agentStats";
import type { AgentDetailProps, AgentDetailViewProps } from "./types";
import { useAgentRemovalViewModel } from "./useAgentRemovalViewModel";
import { useReadableIntents } from "../../useReadableIntents";

const PENDING_STATUSES = [...AGENT_INTENT_PENDING_STATUSES];
const PROPOSALS_PAGE_SIZE = 50;
const REFRESH = { pollingInterval: AGENT_INTENT_REFRESH_INTERVAL_MS };

export function useAgentDetailViewModel({
  agentPubkey,
  onTitleChange,
  onOpenIntent,
  onViewHistory,
  onCopyPrompt,
  removal,
  trackUsdRates,
}: AgentDetailProps): AgentDetailViewProps {
  const profileQuery = useGetAgentProfileQuery(agentPubkey);
  const statsQuery = useGetAgentIntentStatsQuery({ agentPubkey }, REFRESH);
  const intentsQuery = useGetAgentIntentsInfiniteQuery(
    { status: PENDING_STATUSES, agentPubkey, pageSize: PROPOSALS_PAGE_SIZE },
    REFRESH,
  );

  const profile = profileQuery.data ?? undefined;
  const name = agentName(agentPubkey, profile);
  const isProfileSettled = !profileQuery.isLoading;
  useEffect(() => {
    if (isProfileSettled) onTitleChange(name);
  }, [isProfileSettled, name, onTitleChange]);
  const { onRemove, sheet: removalSheet } = useAgentRemovalViewModel({
    agentPubkey,
    name,
    removal,
  });

  const { intents: proposals, unavailableCount: unavailableProposalCount } = useReadableIntents(
    intentsQuery.data?.pages,
    trackUsdRates,
  );

  if (profileQuery.isLoading || statsQuery.isLoading || intentsQuery.isLoading) {
    return { status: "loading" };
  }
  const stats = statsQuery.data;
  if (profileQuery.data === undefined || !stats || !intentsQuery.data) {
    if (profileQuery.isFetching || statsQuery.isFetching || intentsQuery.isFetching) {
      return { status: "loading" };
    }
    return {
      status: "error",
      onRetry: () => {
        profileQuery.refetch();
        statsQuery.refetch();
        intentsQuery.refetch();
      },
    };
  }

  const agentHasHistory = hasHistory(stats, {
    loadedCount: intentsQuery.data.pages.reduce(
      (count, page) => count + page.intents.length + page.unreadable.length,
      0,
    ),
    hasMore: intentsQuery.hasNextPage,
  });

  return {
    status: "ready",
    agentPubkey,
    name,
    avatar: parseAgentIconRef(profile?.profile.iconRef),
    agentId: formatAgentId(agentPubkey),
    activeSince: profile ? formatNumericDate(profile.createdAt) : undefined,
    source: profile
      ? { id: profile.profile.source, label: agentSourceLabel(profile.profile.source) }
      : undefined,
    description: profile?.profile.description,
    stats: {
      approved: stats.approved,
      rejected: stats.rejected,
      acceptedPercent: acceptedPercent(stats),
    },
    proposals,
    unavailableProposalCount,
    moreProposals: intentsQuery.hasNextPage
      ? {
          isLoading: intentsQuery.isFetchingNextPage,
          hasFailed: intentsQuery.isFetchNextPageError,
          onLoad: () => void intentsQuery.fetchNextPage(),
        }
      : undefined,
    hasHistory: agentHasHistory,
    onOpenIntent,
    onViewHistory: agentHasHistory ? onViewHistory : undefined,
    onCopyExample: onCopyPrompt,
    onRemove,
    removalSheet,
  };
}
