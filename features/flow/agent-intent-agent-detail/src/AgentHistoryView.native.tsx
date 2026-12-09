import React from "react";
import { ScrollView } from "react-native";
import { Banner, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import { ErrorState, IntentRow, LoadingState } from "@features/platform-agent-intent/native";
import type { AgentHistoryViewProps } from "./AgentDetail.types";
import { MoreProposalsFooter } from "./MoreProposalsFooter";

type ReadyProps = Extract<AgentHistoryViewProps, { status: "ready" }>;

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
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      {unavailableIntentCount > 0 ? (
        <Banner
          appearance="warning"
          title={t("agentIntent.history.unavailable", { count: unavailableIntentCount })}
        />
      ) : null}
      {isEmpty ? (
        <Text typography="body2" lx={{ color: "muted" }} testID="agent-intent-history-empty">
          {t("agentIntent.history.empty")}
        </Text>
      ) : (
        intents.map(({ id, status, summary, usdValue }) => (
          <IntentRow
            key={id}
            summary={summary}
            usdValue={usdValue}
            agentName={name}
            agentAvatar={avatar}
            status={status}
            onPress={() => onOpenIntent(id)}
          />
        ))
      )}
      {moreIntents ? <MoreProposalsFooter {...moreIntents} /> : null}
    </ScrollView>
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
