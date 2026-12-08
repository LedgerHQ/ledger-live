import React from "react";
import { ScrollView } from "react-native";
import { Banner, Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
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

function InfoTile({
  label,
  value,
  leading,
}: Readonly<{ label: string; value: string; leading?: React.ReactNode }>) {
  return (
    <Box
      lx={{ flex: 1, gap: "s4", padding: "s12", borderRadius: "lg", backgroundColor: "surface" }}
    >
      <Text typography="body3" lx={{ color: "muted" }}>
        {label}
      </Text>
      <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
        {leading}
        <Text typography="body2SemiBold" lx={{ flex: 1, color: "base" }}>
          {value}
        </Text>
      </Box>
    </Box>
  );
}

function AcceptanceCard({ stats }: Readonly<{ stats: ReadyProps["stats"] }>) {
  const { t } = useTranslation();
  return (
    <Box
      lx={{ gap: "s12", padding: "s16", borderRadius: "lg", backgroundColor: "surface" }}
      testID="agent-intent-acceptance"
    >
      <Text typography="body2SemiBold" lx={{ color: "base" }}>
        {stats.acceptedPercent === undefined
          ? t("agentIntent.detail.statsUndecided", { total: stats.total })
          : t("agentIntent.detail.stats", { total: stats.total, percent: stats.acceptedPercent })}
      </Text>
      <Box
        lx={{ flexDirection: "row", gap: "s8" }}
        accessible
        accessibilityLabel={t("agentIntent.detail.acceptanceBar", {
          approved: stats.approved,
          rejected: stats.rejected,
        })}
      >
        {stats.approved > 0 ? (
          <Box
            testID="agent-intent-acceptance-approved"
            lx={{
              flex: stats.approved,
              height: "s8",
              borderRadius: "xs",
              backgroundColor: "successStrong",
            }}
          />
        ) : null}
        {stats.rejected > 0 ? (
          <Box
            testID="agent-intent-acceptance-rejected"
            lx={{
              flex: stats.rejected,
              height: "s8",
              borderRadius: "xs",
              backgroundColor: "errorStrong",
            }}
          />
        ) : null}
        {stats.acceptedPercent === undefined ? (
          <Box
            testID="agent-intent-acceptance-undecided"
            lx={{ flex: 1, height: "s8", borderRadius: "xs", backgroundColor: "mutedStrong" }}
          />
        ) : null}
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
  verifiedSince,
  source,
  description,
  stats,
  proposals,
  unavailableProposalCount,
  moreProposals,
  onOpenIntent,
  onEditDescription,
}: ReadyProps) {
  const { t } = useTranslation();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }}>
      <Box lx={{ alignItems: "center" }}>
        <AgentAvatar avatar={avatar} size={128} />
      </Box>
      <Box lx={{ gap: "s16" }}>
        <Box lx={{ flexDirection: "row", gap: "s8" }}>
          <InfoTile label={t("agentIntent.detail.agentId")} value={agentId} />
          {verifiedSince ? (
            <InfoTile label={t("agentIntent.detail.verifiedSince")} value={verifiedSince} />
          ) : null}
          {source ? (
            <InfoTile
              label={t("agentIntent.detail.source")}
              value={source.label}
              leading={<AgentSourceLogo source={source.id} size={16} />}
            />
          ) : null}
        </Box>
        {stats.total > 0 ? <AcceptanceCard stats={stats} /> : null}
        <Box
          lx={{ gap: "s12", padding: "s16", borderRadius: "lg", backgroundColor: "muted" }}
          testID="agent-intent-about"
        >
          <Text typography="body2SemiBold" lx={{ color: "base" }}>
            {t("agentIntent.detail.about")}
          </Text>
          {description ? (
            <Text typography="body3" lx={{ color: "muted" }}>
              {description}
            </Text>
          ) : null}
          <Box lx={{ alignItems: "flex-start" }}>
            <Button appearance="transparent" size="md" onPress={onEditDescription}>
              {t("agentIntent.detail.editDescription")}
            </Button>
          </Box>
        </Box>
      </Box>
      <Box lx={{ gap: "s16" }}>
        <Text typography="heading5SemiBold" lx={{ color: "base" }}>
          {t("agentIntent.detail.proposals")}
        </Text>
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
