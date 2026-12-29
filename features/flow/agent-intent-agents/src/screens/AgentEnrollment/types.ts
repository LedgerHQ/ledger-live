import type { AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentAvatar } from "@features/platform-agent-intent";
import type { AgentPageScroll } from "@features/platform-agent-intent/native";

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

export type AgentProfileField = "name" | "description";

export type AgentProfileEdits = Readonly<Partial<Record<AgentProfileField, string>>>;

export type AgentProfileSaveOptions = Readonly<{ iconRef?: string; description?: string }>;

export type AgentDeviceStepsInput = Readonly<{ name: string }>;

/** `name` is the one the steps used, which an earlier device write may have fixed. */
export type AgentDeviceStepsOutcome = Readonly<{ name: string }>;

export type AgentImagePicker = (shown: readonly AgentAvatar[], current: AgentAvatar) => AgentAvatar;

export type AgentProfileSheet = Readonly<{
  field: AgentProfileField;
  text: string;
  maxLength: number;
  canSave: boolean;
  image?: Readonly<{ avatar: AgentAvatar; onGenerate: () => void }>;
  onChangeText: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
}>;

export type AgentEnrollmentSteps = Readonly<{
  connect: () => Promise<void>;
  runDeviceSteps: (input: AgentDeviceStepsInput) => Promise<AgentDeviceStepsOutcome>;
  fixedName: () => string | undefined;
  saveProfile: (options?: AgentProfileSaveOptions) => Promise<void>;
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
  onClose: () => void;
  onOpenAgent: (agentPubkey: AgentPubkey, name: string) => void;
  headerHeight?: number;
  scrollY?: AgentPageScroll;
  isFocused?: boolean;
}>;

export type EnrollmentDelivery = "delivering" | "delivered" | "failed" | "expired";

export type EnrollmentStep = "review" | "connecting" | "device" | "saving" | "rejecting";

export type EnrollmentCommit = "none" | "possible" | "known";

export type EnrollmentProblem =
  | Readonly<{ kind: "unreachable" }>
  | Readonly<{ kind: "declined" }>
  | Readonly<{
      kind: "failed";
      reason: "expired" | "otherTrustchain" | "name" | "description" | "unknown";
    }>
  | Readonly<{ kind: "profile" }>
  | Readonly<{ kind: "rejectRefused" }>;

export type EnrollmentAgent = Readonly<{
  name: string;
  description: string;
  isNameWrittenByAgent: boolean;
  isDescriptionWrittenByAgent: boolean;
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
      onRetry: () => void;
      onClose: () => void;
    }>
  | Readonly<{
      status: "alreadyAdded";
      name: string;
      onOpenAgent: () => void;
      onClose: () => void;
    }>
  | Readonly<{
      status: "review";
      agent: EnrollmentAgent;
      recovery: boolean;
      step: EnrollmentStep;
      commit: EnrollmentCommit;
      problem: EnrollmentProblem | undefined;
      canApprove: boolean;
      /** False once the device may hold the agent's member name. */
      canEditName: boolean;
      profileSheet: AgentProfileSheet | undefined;
      onEditName: () => void;
      onEditDescription: () => void;
      isAgentIdInfoOpen: boolean;
      onShowAgentIdInfo: () => void;
      onHideAgentIdInfo: () => void;
      onApprove: () => void;
      onReject: () => void;
      onContinue: () => void;
      onDismissProblem: () => void;
    }>
  | Readonly<{
      status: "delivery";
      delivery: EnrollmentDelivery;
      recovery: boolean;
      onRetry: () => void;
      onOpenAgent: () => void;
    }>;
