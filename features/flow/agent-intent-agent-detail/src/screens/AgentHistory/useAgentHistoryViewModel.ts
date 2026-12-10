import { useGetAgentIntentsInfiniteQuery, useGetAgentProfileQuery } from "@domain/api-agent-intent";
import { AGENT_INTENT_HISTORY_STATUSES } from "@domain/entity-agent-intent";
import { agentName, parseAgentIconRef } from "@features/platform-agent-intent";
import type { AgentHistoryProps, AgentHistoryViewProps } from "./types";
import { useReadableIntents } from "../../useReadableIntents";

const HISTORY_STATUSES = [...AGENT_INTENT_HISTORY_STATUSES];
const HISTORY_PAGE_SIZE = 50;
const REFRESH_ON_OPEN = { refetchOnMountOrArgChange: true };

export function useAgentHistoryViewModel({
  agentPubkey,
  onOpenIntent,
  trackUsdRates,
}: AgentHistoryProps): AgentHistoryViewProps {
  const profileQuery = useGetAgentProfileQuery(agentPubkey);
  const intentsQuery = useGetAgentIntentsInfiniteQuery(
    { status: HISTORY_STATUSES, agentPubkey, pageSize: HISTORY_PAGE_SIZE },
    REFRESH_ON_OPEN,
  );
  const { intents, unavailableCount } = useReadableIntents(intentsQuery.data?.pages, trackUsdRates);

  if (profileQuery.isLoading || intentsQuery.isLoading) return { status: "loading" };
  if (profileQuery.data === undefined || !intentsQuery.data) {
    if (profileQuery.isFetching || intentsQuery.isFetching) return { status: "loading" };
    return {
      status: "error",
      onRetry: () => {
        profileQuery.refetch();
        intentsQuery.refetch();
      },
    };
  }

  const profile = profileQuery.data ?? undefined;
  return {
    status: "ready",
    name: agentName(agentPubkey, profile),
    avatar: parseAgentIconRef(profile?.profile.iconRef),
    intents,
    unavailableIntentCount: unavailableCount,
    moreIntents: intentsQuery.hasNextPage
      ? {
          isLoading: intentsQuery.isFetchingNextPage,
          hasFailed: intentsQuery.isFetchNextPageError,
          onLoad: () => void intentsQuery.fetchNextPage(),
        }
      : undefined,
    onOpenIntent,
  };
}
