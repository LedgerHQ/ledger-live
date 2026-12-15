import React from "react";
import { FlatList } from "react-native";
import { Banner, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import { ErrorState, IntentRow, LoadingState } from "@features/platform-agent-intent/native";
import { MoreProposalsFooter } from "../../MoreProposalsFooter";
import type { ProposalData } from "../../types";
import type { AgentHistoryViewProps } from "./types";

type ReadyProps = Extract<AgentHistoryViewProps, { status: "ready" }>;

function intentKey({ id }: ProposalData): string {
  return id;
}

function ReadyHistory({
  name,
  avatar,
  intents,
  unavailableIntentCount,
  moreIntents,
  onOpenIntent,
}: ReadyProps) {
  const { t } = useTranslation();
  const isEmpty = intents.length === 0 && unavailableIntentCount === 0 && !moreIntents;
  return (
    <FlatList
      data={intents}
      keyExtractor={intentKey}
      contentContainerStyle={{ padding: 16, gap: 16 }}
      testID="agent-intent-history-list"
      ListHeaderComponent={
        unavailableIntentCount > 0 ? (
          <Banner
            appearance="warning"
            title={t("agentIntent.history.unavailable", { count: unavailableIntentCount })}
          />
        ) : null
      }
      ListEmptyComponent={
        isEmpty ? (
          <Text typography="body2" lx={{ color: "muted" }} testID="agent-intent-history-empty">
            {t("agentIntent.history.empty")}
          </Text>
        ) : null
      }
      ListFooterComponent={moreIntents ? <MoreProposalsFooter {...moreIntents} /> : null}
      renderItem={({ item: { id, status, summary, usdValue } }) => (
        <IntentRow
          summary={summary}
          usdValue={usdValue}
          agentName={name}
          agentAvatar={avatar}
          status={status}
          onPress={() => onOpenIntent(id)}
        />
      )}
    />
  );
}

export function AgentHistoryView(props: AgentHistoryViewProps) {
  const { t } = useTranslation();
  switch (props.status) {
    case "loading":
      return <LoadingState />;
    case "error":
      return (
        <ErrorState description={t("agentIntent.history.loadFailed")} onRetry={props.onRetry} />
      );
    case "ready":
      return <ReadyHistory {...props} />;
  }
}
