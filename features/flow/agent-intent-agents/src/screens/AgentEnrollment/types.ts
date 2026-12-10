import type { AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar } from "@features/platform-agent-intent";

export type AgentLinkRequest = Readonly<{
  publicKey: string;
  name: string;
  description: string;
  source: string;
  expiresAt: string;
  signature: string;
  recovery?: true;
}>;

export type AgentLinkInvalidReason =
  | "outdated"
  | "incomplete"
  | "unsupportedKey"
  | "expired"
  | "invalid";

export type AgentLinkValidation =
  | Readonly<{ status: "valid"; request: AgentLinkRequest }>
  | Readonly<{ status: "invalid"; reason: AgentLinkInvalidReason; recovery: boolean }>;

export type AgentEnrollmentSteps = Readonly<{
  connect: () => Promise<void>;
  runDeviceSteps: () => Promise<unknown>;
  saveProfile: (options?: { readonly iconRef?: string }) => Promise<void>;
  deliver: () => Promise<void>;
  reject: () => Promise<void>;
  close: () => void;
}>;

export type AgentEnrollmentPort = Readonly<{
  validateLink: (search: Readonly<Record<string, unknown>>) => AgentLinkValidation;
  startEnrollment?: (request: AgentLinkRequest) => AgentEnrollmentSteps;
}>;

export type AgentEnrollmentProps = Readonly<{
  search: Readonly<Record<string, unknown>>;
  port: AgentEnrollmentPort;
  onDone: () => void;
  onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
}>;

export type EnrollmentDelivery = "delivering" | "delivered" | "failed" | "expired";

export type EnrollmentStep = "review" | "connecting" | "device" | "saving" | "rejecting";

export type EnrollmentCommit = "none" | "possible" | "known";

export type EnrollmentProblem =
  | Readonly<{ kind: "unreachable" }>
  | Readonly<{ kind: "declined" }>
  | Readonly<{ kind: "failed"; reason: "expired" | "otherTrustchain" | "unknown" }>
  | Readonly<{ kind: "profile" }>
  | Readonly<{ kind: "rejectRefused" }>;

export type EnrollmentAgent = Readonly<{
  name: string;
  description: string;
  agentId: string;
  sourceLabel: string;
  source: string;
  avatar: AgentAvatar | undefined;
}>;

export type AgentEnrollmentViewProps =
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "error"; onRetry: () => void }>
  | Readonly<{
      status: "invalid";
      reason: AgentLinkInvalidReason;
      recovery: boolean;
      onDone: () => void;
    }>
  | Readonly<{
      status: "alreadyAdded";
      name: string;
      onOpenAgent: () => void;
    }>
  | Readonly<{
      status: "review";
      agent: EnrollmentAgent;
      recovery: boolean;
      step: EnrollmentStep;
      commit: EnrollmentCommit;
      problem: EnrollmentProblem | undefined;
      canApprove: boolean;
      onApprove: () => void;
      onReject: () => void;
      onContinue: () => void;
    }>
  | Readonly<{
      status: "delivery";
      delivery: EnrollmentDelivery;
      recovery: boolean;
      onRetry: () => void;
      onOpenAgent: () => void;
    }>;
