import React from "react";
import { View } from "react-native";
import CryptoIcon from "@ledgerhq/crypto-icons/native";
import {
  Box,
  Card,
  CardContent,
  CardContentTitle,
  CardFooter,
  CardHeader,
  CardLeading,
  CardTrailing,
  DotIcon,
  Tag,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { ArrowUp } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { AgentIntentRecordStatus } from "@domain/entity-agent-intent";
import { useTranslation } from "@shared/i18n";
import type { AgentAvatar as AgentAvatarValue } from "../display/agentAvatar";
import { intentStatusAppearance, isKnownIntentStatus } from "../display/intentStatus";
import { displayAmount, type AssetAmount, type IntentSummary } from "../display/intentSummary";
import { AgentAvatar } from "./AgentAvatar";

const MARK_SIZE = 48;
const SWAP_ICON_SIZE = 32;
const FOOTER_ROW = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
} as const;

type IntentRowProps = Readonly<{
  summary: Exclude<IntentSummary, { kind: "unknown" }>;
  usdValue?: string;
  agentName: string;
  agentAvatar: AgentAvatarValue | undefined;
  status?: AgentIntentRecordStatus;
  onPress: () => void;
}>;

function StatusRow({ status }: Readonly<{ status: AgentIntentRecordStatus }>) {
  const { t } = useTranslation();
  return (
    <Box lx={FOOTER_ROW}>
      <Text typography="body3" lx={{ color: "muted" }}>
        {t("agentIntent.intent.state")}
      </Text>
      <Tag
        size="sm"
        appearance={intentStatusAppearance(status)}
        label={isKnownIntentStatus(status) ? t(`agentIntent.status.${status}`) : status}
      />
    </Box>
  );
}

function SendMark({ asset }: Readonly<{ asset: AssetAmount }>) {
  return (
    <DotIcon
      icon={ArrowUp}
      appearance="muted"
      pin="top-end"
      size={20}
      testID="agent-intent-send-mark"
    >
      <CryptoIcon ledgerId={asset.ledgerId} ticker={asset.ticker} size={MARK_SIZE} />
    </DotIcon>
  );
}

function SwapMark({ from, to }: Readonly<{ from: AssetAmount; to: AssetAmount }>) {
  return (
    <View style={{ width: MARK_SIZE, height: MARK_SIZE }} testID="agent-intent-swap-mark">
      <View style={{ position: "absolute", top: 0, start: 0 }}>
        <CryptoIcon ledgerId={from.ledgerId} ticker={from.ticker} size={SWAP_ICON_SIZE} />
      </View>
      <View style={{ position: "absolute", end: 0, bottom: 0 }}>
        <CryptoIcon ledgerId={to.ledgerId} ticker={to.ticker} size={SWAP_ICON_SIZE} />
      </View>
    </View>
  );
}

export function IntentRow({
  summary,
  usdValue,
  agentName,
  agentAvatar,
  status,
  onPress,
}: IntentRowProps) {
  const { t } = useTranslation();
  const leading = summary.kind === "send" ? summary.asset : summary.from;
  const title =
    summary.kind === "send"
      ? t("agentIntent.intent.send", { ticker: summary.asset.ticker })
      : t("agentIntent.intent.swap", { from: summary.from.ticker, to: summary.to.ticker });

  return (
    <Card type="interactive" onPress={onPress} testID={`agent-intent-row-${summary.id}`}>
      <CardHeader>
        <CardLeading>
          {summary.kind === "send" ? (
            <SendMark asset={summary.asset} />
          ) : (
            <SwapMark from={summary.from} to={summary.to} />
          )}
          <CardContent>
            <CardContentTitle>{title}</CardContentTitle>
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <Box lx={{ alignItems: "flex-end" }}>
            <Text typography="body2SemiBold" lx={{ color: "base" }}>
              {displayAmount(leading)}
            </Text>
            {usdValue ? (
              <Text typography="body3" lx={{ color: "muted" }}>
                {usdValue}
              </Text>
            ) : null}
          </Box>
        </CardTrailing>
      </CardHeader>
      <CardFooter
        appearance="no-background"
        lx={{ borderTopWidth: "s1", borderColor: "mutedSubtle" }}
      >
        <Box lx={FOOTER_ROW}>
          <Text typography="body3" lx={{ color: "muted" }}>
            {t("agentIntent.intent.agent")}
          </Text>
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
            <Text typography="body3SemiBold" lx={{ color: "base" }}>
              {agentName}
            </Text>
            <AgentAvatar avatar={agentAvatar} size={16} />
          </Box>
        </Box>
        {status ? <StatusRow status={status} /> : null}
      </CardFooter>
    </Card>
  );
}
