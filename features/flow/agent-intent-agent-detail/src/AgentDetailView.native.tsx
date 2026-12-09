import React from "react";
import { ScrollView } from "react-native";
import { Banner, Box, Button, ProgressBar, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import {
  AgentAvatar,
  AgentSourceLogo,
  ErrorState,
  IntentRow,
  LoadingState,
} from "@features/platform-agent-intent/native";
import type { AgentDetailViewProps, MoreProposals } from "./AgentDetail.types";

type ReadyProps = Extract<AgentDetailViewProps, { status: "ready" }>;

function ApprovalRate({ stats }: Readonly<{ stats: ReadyProps["stats"] }>) {
  const { t } = useTranslation();
  const isUndecided = stats.acceptedPercent === undefined;
  return (
    <Box
      lx={{
        flexDirection: "row",
        alignItems: "center",
        gap: "s12",
        paddingHorizontal: "s8",
        paddingVertical: "s4",
        borderRadius: "full",
        backgroundColor: "mutedTransparent",
      }}
      testID="agent-intent-approval-rate"
    >
      <Text typography="body2" lx={{ color: "muted" }}>
        {t("agentIntent.detail.approvalRate")}
      </Text>
      <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
        <Text typography="body2" lx={{ color: isUndecided ? "muted" : "success" }}>
          {isUndecided
            ? t("agentIntent.detail.approvalRateUndecided")
            : t("agentIntent.detail.approvalRateValue", { percent: stats.acceptedPercent })}
        </Text>
        <ProgressBar
          value={stats.acceptedPercent ?? 0}
          appearance="success"
          accessibilityLabel={t("agentIntent.detail.acceptanceBar", {
            approved: stats.approved,
            rejected: stats.rejected,
          })}
          lx={{ width: "s64" }}
        />
      </Box>
    </Box>
  );
}

function MoreProposalsFooter({ isLoading, hasFailed, onLoad }: MoreProposals) {
  const { t } = useTranslation();
  if (hasFailed) {
    return (
      <Box lx={{ alignItems: "center", gap: "s8" }} testID="agent-intent-more-proposals-failed">
        <Text typography="body3" lx={{ color: "error" }}>
          {t("agentIntent.detail.moreProposalsFailed")}
        </Text>
        <Button appearance="gray" size="sm" onPress={onLoad}>
          {t("agentIntent.error.retry")}
        </Button>
      </Box>
    );
  }
  return (
    <Button appearance="gray" size="md" loading={isLoading} onPress={onLoad}>
      {t("agentIntent.detail.moreProposals")}
    </Button>
  );
}

function ReadyDetail({
  name,
  avatar,
  agentId,
  activeSince,
  source,
  description,
  stats,
  proposals,
  unavailableProposalCount,
  moreProposals,
  onOpenIntent,
  onViewHistory,
}: ReadyProps) {
  const { t } = useTranslation();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 32 }}>
      <Box lx={{ alignItems: "center", gap: "s16" }}>
        <AgentAvatar avatar={avatar} size={96} />
        <Box lx={{ alignItems: "center", gap: "s16", paddingVertical: "s12" }}>
          <Box lx={{ alignItems: "center", gap: "s4" }}>
            {source ? (
              <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
                <AgentSourceLogo source={source.id} size={20} />
                <Text typography="body2SemiBold" lx={{ color: "base" }}>
                  {source.label}
                </Text>
              </Box>
            ) : null}
            <Text typography="body2" lx={{ color: "base", textAlign: "center" }}>
              {t("agentIntent.detail.agentId", { id: agentId })}
            </Text>
          </Box>
          {stats.total > 0 ? <ApprovalRate stats={stats} /> : null}
        </Box>
      </Box>
      <Box lx={{ gap: "s12" }} testID="agent-intent-about">
        <Text typography="heading5SemiBold" lx={{ color: "base" }}>
          {t("agentIntent.detail.about")}
        </Text>
        {description ? (
          <Text typography="body2" lx={{ color: "muted" }}>
            {description}
          </Text>
        ) : null}
        {activeSince ? (
          <Text typography="body2" lx={{ color: "muted" }}>
            {t("agentIntent.detail.activeSince", { date: activeSince })}
          </Text>
        ) : null}
      </Box>
      <Box lx={{ gap: "s16" }}>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s16" }}>
          <Text typography="heading5SemiBold" lx={{ flex: 1, color: "base" }}>
            {t("agentIntent.detail.proposals")}
          </Text>
          {onViewHistory ? (
            <Button appearance="gray" size="sm" onPress={onViewHistory}>
              {t("agentIntent.detail.viewHistory")}
            </Button>
          ) : null}
        </Box>
        {unavailableProposalCount > 0 ? (
          <Banner
            appearance="warning"
            title={t("agentIntent.detail.unavailableProposals", {
              count: unavailableProposalCount,
            })}
          />
        ) : null}
        {proposals.length === 0 && unavailableProposalCount === 0 && !moreProposals ? (
          <Text typography="body2" lx={{ color: "muted" }} testID="agent-intent-no-proposals">
            {t("agentIntent.detail.noProposals")}
          </Text>
        ) : (
          proposals.map(({ id, summary, usdValue }) => (
            <IntentRow
              key={id}
              summary={summary}
              usdValue={usdValue}
              agentName={name}
              agentAvatar={avatar}
              onPress={() => onOpenIntent(id)}
            />
          ))
        )}
        {moreProposals ? <MoreProposalsFooter {...moreProposals} /> : null}
      </Box>
    </ScrollView>
  );
}

export function AgentDetailView(props: AgentDetailViewProps) {
  const { t } = useTranslation();
  switch (props.status) {
    case "loading":
      return <LoadingState />;
    case "error":
      return (
        <ErrorState description={t("agentIntent.detail.loadFailed")} onRetry={props.onRetry} />
      );
    case "ready":
      return <ReadyDetail {...props} />;
  }
}
