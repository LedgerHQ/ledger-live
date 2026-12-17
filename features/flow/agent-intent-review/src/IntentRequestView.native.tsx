import React from "react";
import { ScrollView, View } from "react-native";
import CryptoIcon from "@ledgerhq/crypto-icons/native";
import { Banner, Box, Button, Spot, Tag, Text, type SpotProps } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import {
  ArrowDown,
  Check,
  Clock,
  ExternalLink,
  LedgerLogo,
  SparksFill,
  WarningFill,
} from "@ledgerhq/lumen-ui-rnative/symbols";
import type { AgentIntentRecordStatus } from "@domain/entity-agent-intent";
import type { AllowanceResetStepState } from "@features/platform-agent-intent/swap";
import { useTranslation } from "@shared/i18n";
import {
  ErrorState,
  IntentStatusTag,
  LoadingState,
  StateMessage,
} from "@features/platform-agent-intent/native";
import { ProviderMark } from "./ProviderMark/ProviderMark";
import { displayAmount } from "@features/platform-agent-intent";
import type {
  AllowanceResetStep,
  DisplayedValue,
  IntentRequestViewProps,
  RequestActions,
  RequestData,
  RequestLeg,
  SwapBlock,
  SwapQuoteUpdate,
} from "./IntentRequest.types";

type ReadyProps = Extract<IntentRequestViewProps, { status: "ready" }>;
type SwapRequest = Extract<RequestData, { kind: "swap" }>;
type SendRequest = Extract<RequestData, { kind: "send" }>;

function withUsdValue({ amount, usdValue }: DisplayedValue): string {
  return usdValue ? `${amount} (${usdValue})` : amount;
}

function signedPercent(change: number): string {
  return `${change > 0 ? "+" : ""}${change}%`;
}

function swapBlockDescription(
  { retry, unofferedApproval }: SwapBlock,
  ticker: string,
  t: ReturnType<typeof useTranslation>["t"],
): string | undefined {
  if (unofferedApproval)
    return t(`agentIntent.swap.unofferedApproval.${unofferedApproval}`, { ticker });
  return retry ? t("agentIntent.swap.retryDescription") : undefined;
}

function SwapBlockBanner({ block, ticker }: Readonly<{ block: SwapBlock; ticker: string }>) {
  const { t } = useTranslation();
  const { retry } = block;
  return (
    <Banner
      appearance="error"
      title={t(`agentIntent.swap.block.${block.reason}`)}
      description={swapBlockDescription(block, ticker, t)}
      primaryAction={
        retry ? (
          <Button
            appearance="gray"
            size="sm"
            loading={retry.isRetrying}
            onPress={retry.onRetry}
            testID="agent-intent-request-swap-retry"
          >
            {t("agentIntent.swap.tryAgain")}
          </Button>
        ) : undefined
      }
      testID="agent-intent-request-swap-block"
    />
  );
}

function SenderAccountMissingBanner() {
  const { t } = useTranslation();
  return (
    <Banner
      appearance="error"
      title={t("agentIntent.request.senderAccountMissing.title")}
      description={t("agentIntent.request.senderAccountMissing.description")}
      testID="agent-intent-request-sender-missing"
    />
  );
}

function QuoteUpdateNotice({ update }: Readonly<{ update: SwapQuoteUpdate }>) {
  const { t } = useTranslation();
  const amounts = { refreshed: update.refreshed, proposed: update.proposed };
  return (
    <Box
      lx={{ gap: "s4", padding: "s16", borderRadius: "lg", backgroundColor: "muted" }}
      testID="agent-intent-request-quote-update"
    >
      <Text typography="body2SemiBold" lx={{ color: "base" }}>
        {t("agentIntent.swap.quoteUpdated.title")}
      </Text>
      <Text typography="body2" lx={{ color: "muted" }}>
        {update.changePercent === undefined
          ? t("agentIntent.swap.quoteUpdated.description", amounts)
          : t("agentIntent.swap.quoteUpdated.descriptionWithChange", {
              ...amounts,
              change: signedPercent(update.changePercent),
            })}
      </Text>
    </Box>
  );
}

const ALLOWANCE_RESET_MARKER: Record<
  AllowanceResetStepState,
  Pick<SpotProps, "icon" | "appearance">
> = {
  current: { icon: Clock, appearance: "muted" },
  unconfirmed: { icon: WarningFill, appearance: "warning" },
  done: { icon: Check, appearance: "success" },
};

function AllowanceResetNotice({ step }: Readonly<{ step: AllowanceResetStep }>) {
  const { t } = useTranslation();
  return (
    <Box
      lx={{
        flexDirection: "row",
        alignItems: "center",
        gap: "s12",
        padding: "s16",
        borderRadius: "lg",
        backgroundColor: "muted",
      }}
      testID="agent-intent-request-allowance-reset"
    >
      <Spot
        {...ALLOWANCE_RESET_MARKER[step.state]}
        size={32}
        accessibilityLabel={t(`agentIntent.swap.allowanceReset.state.${step.state}`)}
      />
      <Box lx={{ flex: 1, gap: "s4" }}>
        <Text typography="body2SemiBold" lx={{ color: "base" }}>
          {t("agentIntent.swap.allowanceReset.title", { ticker: step.ticker })}
        </Text>
        <Text typography="body2" lx={{ color: "muted" }}>
          {t("agentIntent.swap.allowanceReset.description", { ticker: step.ticker })}
        </Text>
      </Box>
    </Box>
  );
}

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
          flexDirection: "row",
          alignItems: "center",
          gap: "s8",
          paddingHorizontal: "s12",
          paddingVertical: "s10",
          borderTopWidth: "s1",
          borderColor: "mutedSubtle",
        }}
      >
        <Text typography="body2SemiBold" lx={{ color: "base", flexShrink: 1 }} numberOfLines={1}>
          {leg.account}
        </Text>
        {leg.balance ? (
          <>
            <Box lx={{ height: "s12", borderLeftWidth: "s1", borderColor: "mutedSubtle" }} />
            <Text
              typography="body2"
              lx={{ color: "muted", flexShrink: 1 }}
              numberOfLines={1}
              testID={`${testID}-balance`}
            >
              {withUsdValue(leg.balance)}
            </Text>
          </>
        ) : null}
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

function ResolvedStatus({ status }: Readonly<{ status: AgentIntentRecordStatus }>) {
  const { t } = useTranslation();
  return (
    <Box
      lx={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
      testID="agent-intent-request-status"
    >
      <Text typography="body2" lx={{ color: "muted" }}>
        {t("agentIntent.intent.state")}
      </Text>
      <IntentStatusTag status={status} />
    </Box>
  );
}

function RequestFooter({ actions }: Readonly<{ actions: RequestActions }>) {
  const { t } = useTranslation();
  if (actions.kind === "resolved") {
    return actions.onOpenExplorer ? (
      <Box lx={{ paddingHorizontal: "s16", paddingVertical: "s24" }}>
        <Button
          appearance="gray"
          size="lg"
          isFull
          icon={ExternalLink}
          onPress={actions.onOpenExplorer}
          testID="agent-intent-request-explorer"
        >
          {t("agentIntent.request.viewInExplorer")}
        </Button>
      </Box>
    ) : null;
  }
  return (
    <Box lx={{ gap: "s16", paddingHorizontal: "s16", paddingVertical: "s24" }}>
      <Button
        appearance="base"
        size="lg"
        isFull
        icon={LedgerLogo}
        disabled={actions.isReviewDisabled}
        loading={actions.isReviewLoading}
        onPress={actions.onReview}
        testID="agent-intent-request-review"
      >
        {t("agentIntent.request.review")}
      </Button>
      <Button
        appearance="red"
        size="lg"
        isFull
        onPress={actions.onReject}
        testID="agent-intent-request-reject"
      >
        {t("agentIntent.request.reject")}
      </Button>
    </Box>
  );
}

function EstimatedFee({ fee }: Readonly<{ fee: DisplayedValue }>) {
  const { t } = useTranslation();
  return (
    <Text typography="body2" lx={{ color: "muted" }} testID="agent-intent-request-estimated-fee">
      {t("agentIntent.request.estimatedFees", { fee: fee.usdValue ?? fee.amount })}
    </Text>
  );
}

function SwapDetails({ request }: Readonly<{ request: SwapRequest }>) {
  const { t } = useTranslation();
  return (
    <>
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
        <Text typography="body2" lx={{ color: "muted", flex: 1 }} numberOfLines={1}>
          {t("agentIntent.request.provider", { provider: request.provider.label })}
        </Text>
        {request.estimatedFee ? <EstimatedFee fee={request.estimatedFee} /> : null}
      </Box>
      {request.quoteUpdate ? <QuoteUpdateNotice update={request.quoteUpdate} /> : null}
      {request.allowanceReset ? <AllowanceResetNotice step={request.allowanceReset} /> : null}
    </>
  );
}

function SendDetails({ request }: Readonly<{ request: SendRequest }>) {
  const { t } = useTranslation();
  return (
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
      {request.estimatedFee ? <EstimatedFee fee={request.estimatedFee} /> : null}
      {request.memo ? (
        <Text typography="body2" lx={{ color: "muted" }}>
          {t("agentIntent.request.memo", { memo: request.memo })}
        </Text>
      ) : null}
    </Box>
  );
}

function SwapDisclaimer() {
  const { t } = useTranslation();
  return (
    <Text typography="body4" lx={{ color: "muted" }} testID="agent-intent-request-disclaimer">
      {t("agentIntent.swap.disclaimer")}
    </Text>
  );
}

function ReadyRequest({ request, actions, isSenderAccountMissing }: ReadyProps) {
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
        {actions.kind === "resolved" ? <ResolvedStatus status={actions.status} /> : null}
        {isSenderAccountMissing ? <SenderAccountMissingBanner /> : null}
        {request.kind === "swap" && request.block ? (
          <SwapBlockBanner block={request.block} ticker={request.send.ticker} />
        ) : null}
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
          <SwapDetails request={request} />
        ) : (
          <SendDetails request={request} />
        )}
        {request.description ? <AgentDescription description={request.description} /> : null}
        {request.kind === "swap" ? <SwapDisclaimer /> : null}
      </ScrollView>
      <RequestFooter actions={actions} />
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
