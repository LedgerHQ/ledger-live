import { useEffect, useMemo } from "react";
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
  summarizeIntent,
  useUsdValueOf,
  type AssetAmount,
} from "@features/platform-agent-intent";
import { acceptedPercent } from "./agentStats";
import type { AgentDetailProps, AgentDetailViewProps, ProposalData } from "./AgentDetail.types";

const PENDING_STATUSES = [...AGENT_INTENT_PENDING_STATUSES];
const PROPOSALS_PAGE_SIZE = 50;
const REFRESH = { pollingInterval: AGENT_INTENT_REFRESH_INTERVAL_MS };

function pricedAsset({ summary }: ProposalData): AssetAmount {
  return summary.kind === "send" ? summary.asset : summary.from;
}

export function useAgentDetailViewModel({
  agentPubkey,
  onTitleChange,
  onOpenIntent,
  onEditDescription,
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

  const { proposals, unavailableProposalCount } = useMemo(() => {
    const pages = intentsQuery.data?.pages ?? [];
    const summaries = pages.flatMap(page =>
      page.intents.map(record => ({ id: record.id, summary: summarizeIntent(record) })),
    );
    const readable = summaries.filter(
      (proposal): proposal is ProposalData => proposal.summary.kind !== "unknown",
    );
    const unreadableCount = pages.reduce((count, page) => count + page.unreadable.length, 0);
    return {
      proposals: readable,
      unavailableProposalCount: summaries.length - readable.length + unreadableCount,
    };
  }, [intentsQuery.data]);
  const usdValueOf = useUsdValueOf(proposals.map(pricedAsset), trackUsdRates);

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

  return {
    status: "ready",
    agentPubkey,
    name,
    avatar: parseAgentIconRef(profile?.profile.iconRef),
    agentId: formatAgentId(agentPubkey),
    verifiedSince: profile ? formatNumericDate(profile.createdAt) : undefined,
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
    proposals: proposals.map(proposal => ({
      ...proposal,
      usdValue: usdValueOf(pricedAsset(proposal)),
    })),
    unavailableProposalCount,
    moreProposals: intentsQuery.hasNextPage
      ? {
          isLoading: intentsQuery.isFetchingNextPage,
          hasFailed: intentsQuery.isFetchNextPageError,
          onLoad: () => void intentsQuery.fetchNextPage(),
        }
      : undefined,
    onOpenIntent,
    onEditDescription,
  };
}
