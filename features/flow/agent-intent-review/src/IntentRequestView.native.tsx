import React from "react";
import { ScrollView, View } from "react-native";
import CryptoIcon from "@ledgerhq/crypto-icons/native";
import { Box, Button, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { ArrowDown, LedgerLogo, SparksFill } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";
import { ErrorState, LoadingState, StateMessage } from "@features/platform-agent-intent/native";
import { ProviderMark } from "./ProviderMark/ProviderMark";
import { displayAmount } from "@features/platform-agent-intent";
import type { IntentRequestViewProps, RequestLeg } from "./IntentRequest.types";

type ReadyProps = Extract<IntentRequestViewProps, { status: "ready" }>;

function LegCard({
  title,
  leg,
  testID,
}: Readonly<{ title: string; leg: RequestLeg; testID: string }>) {
  return (
    <Box
      lx={{ borderRadius: "lg", backgroundColor: "surface", overflow: "hidden" }}
      testID={testID}
    >
      <Box lx={{ gap: "s12", padding: "s12" }}>
        <Text typography="body2" lx={{ color: "muted" }}>
          {title}
        </Text>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s12" }}>
          <CryptoIcon ledgerId={leg.ledgerId} ticker={leg.ticker} size={48} />
          <Box lx={{ flex: 1 }}>
            <Text typography="body1SemiBold" lx={{ color: "base" }}>
              {displayAmount(leg)}
            </Text>
            {leg.usdValue ? (
              <Text typography="body2" lx={{ color: "muted" }}>
                {leg.usdValue}
              </Text>
            ) : null}
          </Box>
        </Box>
      </Box>
      <Box
        lx={{
          paddingHorizontal: "s12",
          paddingVertical: "s10",
          borderTopWidth: "s1",
          borderColor: "mutedSubtle",
        }}
      >
        <Text typography="body2SemiBold" lx={{ color: "base" }}>
          {leg.account}
        </Text>
      </Box>
    </Box>
  );
}

const BADGE_SIZE = 40;
const BADGE_BORDER = 4;
const LEG_GAP = 16;

function DirectionBadge() {
  const { theme } = useTheme();
  return (
    <View
      style={{
        position: "absolute",
        top: -(LEG_GAP + BADGE_SIZE) / 2,
        end: 12,
        zIndex: 1,
        width: BADGE_SIZE,
        height: BADGE_SIZE,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
        borderWidth: BADGE_BORDER,
        borderColor: theme?.colors.bg.canvas,
        backgroundColor: theme?.colors.bg.surface,
      }}
      testID="agent-intent-request-direction"
    >
      <ArrowDown size={20} />
    </View>
  );
}

function AgentDescription({ description }: Readonly<{ description: string }>) {
  const { t } = useTranslation();
  return (
    <Box
      lx={{ gap: "s8", padding: "s24", borderRadius: "lg", backgroundColor: "surface" }}
      testID="agent-intent-request-description"
    >
      <Box lx={{ alignItems: "flex-start" }}>
        <Tag
          label={t("agentIntent.request.writtenByAgent")}
          appearance="gray"
          size="sm"
          icon={SparksFill}
        />
      </Box>
      <Text typography="body2" lx={{ color: "muted" }}>
        {description}
      </Text>
    </Box>
  );
}

function ReadyRequest({ request, onReview, onReject }: ReadyProps) {
  const { t } = useTranslation();
  if (request.kind === "unknown") {
    return (
      <StateMessage
        title={t("agentIntent.request.unsupported")}
        testID="agent-intent-unsupported"
      />
    );
  }

  return (
    <Box lx={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Box style={{ gap: LEG_GAP }}>
          <LegCard
            title={t("agentIntent.request.send")}
            leg={request.send}
            testID="agent-intent-request-send"
          />
          {request.kind === "swap" ? (
            <View>
              <DirectionBadge />
              <LegCard
                title={t("agentIntent.request.receive")}
                leg={request.receive}
                testID="agent-intent-request-receive"
              />
            </View>
          ) : null}
        </Box>
        {request.kind === "swap" ? (
          <Box
            lx={{
              flexDirection: "row",
              alignItems: "center",
              gap: "s8",
              padding: "s16",
              borderRadius: "lg",
              backgroundColor: "muted",
            }}
            testID="agent-intent-request-provider"
          >
            <ProviderMark provider={request.provider} />
            <Text typography="body2" lx={{ color: "muted" }}>
              {t("agentIntent.request.provider", { provider: request.provider.label })}
            </Text>
          </Box>
        ) : (
          <Box
            lx={{ gap: "s4", padding: "s16", borderRadius: "lg", backgroundColor: "muted" }}
            testID="agent-intent-request-recipient"
          >
            {request.recipientAccount ? (
              <>
                <Text typography="body2SemiBold" lx={{ color: "base" }}>
                  {t("agentIntent.request.recipientAccount", { account: request.recipientAccount })}
                </Text>
                <Text typography="body3" lx={{ color: "muted" }}>
                  {request.recipient}
                </Text>
              </>
            ) : (
              <Text typography="body2" lx={{ color: "muted" }}>
                {t("agentIntent.request.recipient", { address: request.recipient })}
              </Text>
            )}
            {request.memo ? (
              <Text typography="body2" lx={{ color: "muted" }}>
                {t("agentIntent.request.memo", { memo: request.memo })}
              </Text>
            ) : null}
          </Box>
        )}
        {request.description ? <AgentDescription description={request.description} /> : null}
      </ScrollView>
      <Box lx={{ gap: "s16", paddingHorizontal: "s16", paddingVertical: "s24" }}>
        <Button
          appearance="base"
          size="lg"
          isFull
          icon={LedgerLogo}
          onPress={onReview}
          testID="agent-intent-request-review"
        >
          {t("agentIntent.request.review")}
        </Button>
        <Button
          appearance="red"
          size="lg"
          isFull
          onPress={onReject}
          testID="agent-intent-request-reject"
        >
          {t("agentIntent.request.reject")}
        </Button>
      </Box>
    </Box>
  );
}

export function IntentRequestView(props: IntentRequestViewProps) {
  const { t } = useTranslation();
  switch (props.status) {
    case "loading":
      return <LoadingState />;
    case "error":
      return (
        <ErrorState description={t("agentIntent.request.loadFailed")} onRetry={props.onRetry} />
      );
    case "ready":
      return <ReadyRequest {...props} />;
  }
}
