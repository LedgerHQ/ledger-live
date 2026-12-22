import React from "react";
import {
  AmountDisplay,
  Banner,
  Box,
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  DescriptionItemValue,
  MediaImage,
  Tag,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { PositionRow } from "../PositionRows";
import type { StakePositionDetailsViewProps } from "./StakePositionDetailsView.types";

function RewardsHeadline({
  title,
  rewards,
}: Readonly<{ title: string; rewards: NonNullable<StakePositionDetailsViewProps["rewards"]> }>) {
  const { amount, headline } = rewards;
  return (
    <Box lx={{ gap: "s4" }}>
      <Text typography="body3" lx={{ color: "muted" }}>
        {title}
      </Text>
      {headline ? (
        <AmountDisplay
          size="sm"
          value={headline.value}
          formatter={headline.formatter}
          hidden={headline.hidden}
          animate={false}
        />
      ) : null}
      <Text
        typography={headline ? "body3" : "heading1SemiBold"}
        lx={{ color: headline ? "muted" : "base" }}
      >
        {amount.crypto}
      </Text>
    </Box>
  );
}

export function StakePositionDetailsView({
  labels,
  rewards,
  balance,
  apyBadge,
  apyAppearance,
  status,
  account,
  validator,
  exitAction,
  notice,
  showEarnMore,
  onEarnMore,
  onReactivate,
  onSelectExitAction,
  testID,
}: StakePositionDetailsViewProps) {
  return (
    <Box lx={{ flex: 1, justifyContent: "space-between", gap: "s24" }} testID={testID}>
      <Box lx={{ gap: "s24" }}>
        {rewards ? <RewardsHeadline title={labels.totalRewards} rewards={rewards} /> : null}
        {balance || exitAction ? (
          <Card type="info">
            <CardHeader>
              <CardLeading>
                {balance ? (
                  <CardContent>
                    <CardContentTitle>{balance.crypto}</CardContentTitle>
                    <CardContentDescription>{labels.currentBalance}</CardContentDescription>
                  </CardContent>
                ) : null}
              </CardLeading>
              {exitAction ? (
                <CardTrailing>
                  <Button
                    appearance="gray"
                    size="sm"
                    loading={exitAction.isPending}
                    disabled={exitAction.isDisabled}
                    onPress={onSelectExitAction}
                  >
                    {exitAction.label}
                  </Button>
                </CardTrailing>
              ) : null}
            </CardHeader>
          </Card>
        ) : null}
        {notice ? <Banner appearance={notice.appearance} description={notice.text} /> : null}
        <Box lx={{ gap: "s12" }}>
          <Text accessibilityRole="header" typography="heading5SemiBold" lx={{ color: "base" }}>
            {labels.sectionTitle}
          </Text>
          {apyBadge ? (
            <PositionRow label={labels.apy}>
              <Tag size="sm" appearance={apyAppearance} label={apyBadge} />
            </PositionRow>
          ) : null}
          <PositionRow label={labels.status}>
            <DescriptionItemValue>{status}</DescriptionItemValue>
          </PositionRow>
          {account ? (
            <PositionRow label={labels.account}>
              <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
                <DescriptionItemValue>{account.name}</DescriptionItemValue>
                {account.icon}
              </Box>
            </PositionRow>
          ) : null}
          {validator ? (
            <PositionRow label={labels.validator}>
              <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
                <DescriptionItemValue>{validator.name}</DescriptionItemValue>
                <MediaImage
                  size={20}
                  shape="circle"
                  src={validator.imageUrl}
                  fallback={validator.initial}
                  testID="stake-position-validator-image"
                />
              </Box>
            </PositionRow>
          ) : null}
        </Box>
      </Box>
      {showEarnMore || onReactivate ? (
        <Box lx={{ gap: "s24" }}>
          {showEarnMore ? (
            <Button appearance="base" size="lg" isFull onPress={onEarnMore}>
              {labels.earnMore}
            </Button>
          ) : null}
          {onReactivate ? (
            <Button appearance="base" size="lg" isFull onPress={onReactivate}>
              {labels.reactivate}
            </Button>
          ) : null}
        </Box>
      ) : null}
    </Box>
  );
}
