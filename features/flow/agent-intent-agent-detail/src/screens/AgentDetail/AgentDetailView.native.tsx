import React from "react";
import { View } from "react-native";
import { Banner, Box, Button, ProgressBar, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import {
  AgentHeroAvatar,
  AgentHalftoneScrollView,
  type AgentPageScroll,
  AgentSourceLogo,
  ErrorState,
  IntentRow,
  LoadingState,
} from "@features/platform-agent-intent/native";
import type { AgentDetailViewProps } from "./types";
import { MoreProposalsFooter } from "../../MoreProposalsFooter";

type ReadyProps = Extract<AgentDetailViewProps, { status: "ready" }>;
type PageProps = Readonly<{
  headerHeight: number;
  scrollY?: AgentPageScroll;
  isFocused?: boolean;
}>;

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
  headerHeight,
  scrollY,
  isFocused,
}: ReadyProps & PageProps) {
  const { t } = useTranslation();
  return (
    <AgentHalftoneScrollView
      avatar={avatar}
      headerHeight={headerHeight}
      contentStyle={{ padding: 16, paddingTop: 28, gap: 32 }}
      scrollY={scrollY}
      isFocused={isFocused}
      hero={
        <Box lx={{ alignItems: "center", gap: "s16" }}>
          <AgentHeroAvatar
            avatar={avatar}
            size={96}
            replayLabel={t("agentIntent.replayAvatar", { name })}
          />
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
            <ApprovalRate stats={stats} />
          </Box>
        </Box>
      }
      testID="agent-intent-agent-detail"
    >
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
    </AgentHalftoneScrollView>
  );
}

function AgentDetailContent(props: Exclude<AgentDetailViewProps, ReadyProps>) {
  const { t } = useTranslation();
  switch (props.status) {
    case "loading":
      return <LoadingState />;
    case "error":
      return (
        <ErrorState description={t("agentIntent.detail.loadFailed")} onRetry={props.onRetry} />
      );
  }
}

export function AgentDetailView(props: AgentDetailViewProps & PageProps) {
  if (props.status === "ready") return <ReadyDetail {...props} />;
  return (
    <View style={{ flex: 1, marginTop: props.headerHeight }}>
      <AgentDetailContent {...props} />
    </View>
  );
}
