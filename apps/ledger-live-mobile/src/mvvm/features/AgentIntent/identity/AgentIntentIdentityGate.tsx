import React from "react";
import { useTranslation } from "~/context/Locale";
import { AgentIntentIdentityGateView } from "./AgentIntentIdentityGateView";
import { useAgentIntentIdentityGateViewModel } from "./useAgentIntentIdentityGateViewModel";

type AgentIntentIdentityGateProps = Readonly<{
  children: React.ReactNode;
  onLeave?: () => void;
}>;

export function AgentIntentIdentityGate({ children, onLeave }: AgentIntentIdentityGateProps) {
  const { t } = useTranslation();
  const { status, element, start } = useAgentIntentIdentityGateViewModel();

  if (status === "open") return <>{children}</>;

  const isFailed = status === "failed";
  return (
    <AgentIntentIdentityGateView
      status={status}
      title={isFailed ? t("agentIntent.error.title") : t("agentIntent.identity.title")}
      description={
        isFailed ? t("agentIntent.identity.failed") : t("agentIntent.identity.description")
      }
      actionLabel={isFailed ? t("agentIntent.error.retry") : t("agentIntent.identity.start")}
      leaveLabel={t("agentIntent.identity.leave")}
      onAction={start}
      onLeave={onLeave}
      deviceStep={element}
    />
  );
}
