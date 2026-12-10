import React, { type ReactNode } from "react";
import { ScrollView } from "react-native";
import { Banner, Box, Button, Spinner, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import { LedgerLogo, SparksFill } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";
import {
  AgentAvatar,
  AgentSourceLogo,
  ErrorState,
  LoadingState,
  StateMessage,
} from "@features/platform-agent-intent/native";
import type {
  AgentEnrollmentViewProps,
  EnrollmentAgent,
  EnrollmentProblem,
} from "./AgentEnrollment.types";

type ReviewProps = Extract<AgentEnrollmentViewProps, { status: "review" }>;
type DeliveryProps = Extract<AgentEnrollmentViewProps, { status: "delivery" }>;

function Section({
  title,
  children,
  testID,
}: Readonly<{ title?: ReactNode; children: ReactNode; testID?: string }>) {
  return (
    <Box
      lx={{ gap: "s12", padding: "s24", borderRadius: "lg", backgroundColor: "surface" }}
      testID={testID}
    >
      {typeof title === "string" ? (
        <Text typography="body1SemiBold" lx={{ color: "base" }}>
          {title}
        </Text>
      ) : (
        title
      )}
      {children}
    </Box>
  );
}

function Muted({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Text typography="body2" lx={{ color: "muted" }}>
      {children}
    </Text>
  );
}

function AgentDetails({
  agent,
  recovery,
}: Readonly<{ agent: EnrollmentAgent; recovery: boolean }>) {
  const { t } = useTranslation();
  return (
    <>
      <Section
        title={
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s16" }}>
            <Text typography="body1SemiBold" lx={{ color: "base" }}>
              {t("agentIntent.enrollment.role")}
            </Text>
            <Tag
              label={t("agentIntent.request.writtenByAgent")}
              appearance="gray"
              size="sm"
              icon={SparksFill}
            />
          </Box>
        }
        testID="agent-intent-enrollment-role"
      >
        <Muted>{agent.description}</Muted>
      </Section>
      <Section title={t("agentIntent.enrollment.cannotDo.title")}>
        <Muted>{`• ${t("agentIntent.enrollment.cannotDo.funds")}`}</Muted>
        <Muted>{`• ${t("agentIntent.enrollment.cannotDo.keys")}`}</Muted>
      </Section>
      <Section
        title={t("agentIntent.enrollment.agentId", { id: agent.agentId })}
        testID="agent-intent-enrollment-agent-id"
      >
        <Muted>{t("agentIntent.enrollment.agentIdDescription")}</Muted>
      </Section>
      {recovery ? null : (
        <>
          <Section
            title={t("agentIntent.enrollment.accounts.title")}
            testID="agent-intent-enrollment-accounts"
          >
            <Muted>{t("agentIntent.enrollment.accounts.description")}</Muted>
          </Section>
          <Text typography="body4" lx={{ color: "muted", paddingHorizontal: "s16" }}>
            {t("agentIntent.enrollment.disclaimer")}
          </Text>
        </>
      )}
    </>
  );
}

function NextSteps({ agent, recovery }: Readonly<{ agent: EnrollmentAgent; recovery: boolean }>) {
  const { t } = useTranslation();
  return (
    <Section title={t("agentIntent.enrollment.nextSteps")} testID="agent-intent-enrollment-steps">
      <Box lx={{ gap: "s8" }}>
        <Text typography="body2SemiBold" lx={{ color: "base" }}>
          {t("agentIntent.enrollment.proposedBy")}
        </Text>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s12" }}>
          <AgentSourceLogo source={agent.source} size={20} />
          <Box lx={{ flex: 1 }}>
            <Text typography="body2SemiBold" lx={{ color: "base" }}>
              {agent.sourceLabel}
            </Text>
            <Text typography="body3" lx={{ color: "muted" }}>
              {t("agentIntent.detail.agentId", { id: agent.agentId })}
            </Text>
          </Box>
        </Box>
      </Box>
      <Box lx={{ gap: "s8" }}>
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8", flexWrap: "wrap" }}>
          <Text typography="body2SemiBold" lx={{ color: "base" }}>
            {t(
              recovery
                ? "agentIntent.enrollment.recoverStep"
                : "agentIntent.enrollment.approveStep",
            )}
          </Text>
          <Tag label={t("agentIntent.enrollment.deviceAction")} appearance="base" size="sm" />
        </Box>
        <Muted>
          {t(
            recovery
              ? "agentIntent.enrollment.recoverDescription"
              : "agentIntent.enrollment.approveDescription",
          )}
        </Muted>
      </Box>
    </Section>
  );
}

function ProblemBanner({
  problem,
  recovery,
  onContinue,
}: Readonly<{ problem: EnrollmentProblem; recovery: boolean; onContinue: () => void }>) {
  const { t } = useTranslation();
  switch (problem.kind) {
    case "unreachable":
      return (
        <Banner
          appearance="error"
          title={t("agentIntent.enrollment.unreachable.title")}
          description={t("agentIntent.enrollment.unreachable.description")}
          testID="agent-intent-enrollment-unreachable"
        />
      );
    case "declined":
      return (
        <Banner
          appearance="warning"
          title={t("agentIntent.enrollment.declined.title")}
          description={t(
            recovery
              ? "agentIntent.enrollment.declined.recoveryDescription"
              : "agentIntent.enrollment.declined.description",
          )}
          testID="agent-intent-enrollment-declined"
        />
      );
    case "failed":
      return (
        <Banner
          appearance="error"
          title={t(`agentIntent.enrollment.failed.${problem.reason}`)}
          testID="agent-intent-enrollment-failed"
        />
      );
    case "profile":
      return (
        <Banner
          appearance="warning"
          title={t("agentIntent.enrollment.profileFailed.title")}
          description={t("agentIntent.enrollment.profileFailed.description")}
          primaryAction={
            <Button
              appearance="gray"
              size="sm"
              onPress={onContinue}
              testID="agent-intent-enrollment-continue"
            >
              {t("agentIntent.enrollment.profileFailed.continue")}
            </Button>
          }
          testID="agent-intent-enrollment-profile-failed"
        />
      );
    case "rejectRefused":
      return (
        <Banner
          appearance="warning"
          title={t("agentIntent.enrollment.rejectRefused.title")}
          description={t("agentIntent.enrollment.rejectRefused.description")}
          testID="agent-intent-enrollment-reject-refused"
        />
      );
  }
}

function approveLabelKey(step: ReviewProps["step"], commit: ReviewProps["commit"]) {
  switch (step) {
    case "connecting":
      return "agentIntent.enrollment.connecting";
    case "device":
      return "agentIntent.enrollment.confirmOnDevice";
    case "saving":
      return "agentIntent.enrollment.savingProfile";
    default:
      return commit === "known"
        ? "agentIntent.enrollment.profileFailed.retry"
        : "agentIntent.enrollment.review";
  }
}

function ReviewFooter({
  step,
  commit,
  problem,
  recovery,
  canApprove,
  onApprove,
  onReject,
  onContinue,
}: ReviewProps) {
  const { t } = useTranslation();
  const busy = step !== "review";
  const approving = busy && step !== "rejecting";
  const rejectLabelKey =
    step === "rejecting" ? "agentIntent.enrollment.rejecting" : "agentIntent.enrollment.reject";
  return (
    <Box lx={{ gap: "s16", paddingHorizontal: "s16", paddingVertical: "s24" }}>
      {problem ? (
        <ProblemBanner problem={problem} recovery={recovery} onContinue={onContinue} />
      ) : null}
      {canApprove ? null : (
        <Text
          typography="body3"
          lx={{ color: "muted", textAlign: "center" }}
          testID="agent-intent-enrollment-unavailable"
        >
          {t("agentIntent.enrollment.unavailable")}
        </Text>
      )}
      <Button
        appearance="base"
        size="lg"
        isFull
        icon={LedgerLogo}
        disabled={!canApprove || busy}
        loading={approving}
        onPress={onApprove}
        testID="agent-intent-enrollment-approve"
      >
        {t(approveLabelKey(step, commit))}
      </Button>
      {commit === "none" ? (
        <Button
          appearance="red"
          size="lg"
          isFull
          disabled={busy}
          loading={step === "rejecting"}
          onPress={onReject}
          testID="agent-intent-enrollment-reject"
        >
          {t(rejectLabelKey)}
        </Button>
      ) : null}
    </Box>
  );
}

function Review(props: ReviewProps) {
  const { t } = useTranslation();
  const { agent, recovery } = props;
  return (
    <Box lx={{ flex: 1 }} testID="agent-intent-enrollment-review">
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Box lx={{ alignItems: "center", gap: "s8", paddingVertical: "s16" }}>
          <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
            {t(
              recovery ? "agentIntent.enrollment.recoverTitle" : "agentIntent.enrollment.newTitle",
            )}
          </Text>
          <Tag label={t("agentIntent.enrollment.pending")} appearance="base" size="sm" />
          <Box lx={{ paddingVertical: "s16" }}>
            <AgentAvatar avatar={agent.avatar} size={128} />
          </Box>
          <Text
            typography="heading3SemiBold"
            lx={{ color: "base", textAlign: "center" }}
            numberOfLines={1}
          >
            {agent.name}
          </Text>
        </Box>
        <AgentDetails agent={agent} recovery={recovery} />
        <NextSteps agent={agent} recovery={recovery} />
      </ScrollView>
      <ReviewFooter {...props} />
    </Box>
  );
}

function Delivery({ delivery, recovery, onRetry, onOpenAgent }: DeliveryProps) {
  const { t } = useTranslation();
  const enrolledTitle = t(
    recovery
      ? "agentIntent.enrollment.delivery.recovered"
      : "agentIntent.enrollment.delivery.enrolled",
  );
  switch (delivery) {
    case "delivering":
      return (
        <Box
          lx={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: "s16",
            padding: "s16",
          }}
          testID="agent-intent-enrollment-delivering"
        >
          <Text typography="heading5SemiBold" lx={{ color: "base", textAlign: "center" }}>
            {enrolledTitle}
          </Text>
          <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
            {t("agentIntent.enrollment.delivery.delivering")}
          </Text>
          <Spinner size={24} />
        </Box>
      );
    case "delivered":
      return (
        <StateMessage
          title={enrolledTitle}
          description={t("agentIntent.enrollment.delivery.delivered")}
          actionLabel={t("agentIntent.enrollment.delivery.continue")}
          onAction={onOpenAgent}
          testID="agent-intent-enrollment-delivered"
        />
      );
    case "failed":
      return (
        <Box lx={{ flex: 1 }} testID="agent-intent-enrollment-delivery-failed">
          <StateMessage
            title={enrolledTitle}
            description={t("agentIntent.enrollment.delivery.failed")}
          />
          <Box lx={{ gap: "s12", paddingHorizontal: "s16", paddingVertical: "s24" }}>
            <Button
              appearance="base"
              size="lg"
              isFull
              onPress={onRetry}
              testID="agent-intent-enrollment-retry-delivery"
            >
              {t("agentIntent.enrollment.delivery.retry")}
            </Button>
            <Button appearance="gray" size="lg" isFull onPress={onOpenAgent}>
              {t("agentIntent.enrollment.delivery.goToAgent")}
            </Button>
          </Box>
        </Box>
      );
    case "expired":
      return (
        <StateMessage
          title={t("agentIntent.enrollment.delivery.expiredTitle")}
          description={t(
            recovery
              ? "agentIntent.enrollment.delivery.expiredRecovered"
              : "agentIntent.enrollment.delivery.expiredEnrolled",
          )}
          actionLabel={t("agentIntent.enrollment.delivery.goToAgent")}
          onAction={onOpenAgent}
          testID="agent-intent-enrollment-expired"
        />
      );
  }
}

export function AgentEnrollmentView(props: AgentEnrollmentViewProps) {
  const { t } = useTranslation();
  switch (props.status) {
    case "loading":
      return <LoadingState />;
    case "error":
      return (
        <ErrorState description={t("agentIntent.error.description")} onRetry={props.onRetry} />
      );
    case "invalid":
      return (
        <StateMessage
          title={t("agentIntent.enrollment.invalidTitle")}
          description={t(
            `agentIntent.enrollment.invalidReason.${props.recovery ? "recovery" : "enrollment"}.${props.reason}`,
          )}
          actionLabel={t("agentIntent.enrollment.goToAgents")}
          onAction={props.onDone}
          testID="agent-intent-enrollment-invalid"
        />
      );
    case "alreadyAdded":
      return (
        <StateMessage
          title={t("agentIntent.enrollment.alreadyAdded.title")}
          description={t("agentIntent.enrollment.alreadyAdded.description", { name: props.name })}
          actionLabel={t("agentIntent.enrollment.delivery.goToAgent")}
          onAction={props.onOpenAgent}
          testID="agent-intent-enrollment-already-added"
        />
      );
    case "review":
      return <Review {...props} />;
    case "delivery":
      return <Delivery {...props} />;
  }
}
