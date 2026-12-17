import { useCallback, useEffect, useRef, useState } from "react";
import { type AgentProfileList, useGetAgentProfilesQuery } from "@domain/api-agent-intent";
import { AgentPubkeySchema } from "@domain/entity-agent-intent";
import {
  type AgentAvatar,
  agentSourceLabel,
  formatAgentIconRef,
  formatAgentId,
  parseAgentIconRef,
  pickAgentAvatar,
} from "@features/platform-agent-intent";
import type {
  AgentEnrollmentProps,
  AgentEnrollmentSteps,
  AgentEnrollmentViewProps,
  AgentLinkRequest,
  EnrollmentCommit,
  EnrollmentDelivery,
  EnrollmentProblem,
  EnrollmentStep,
} from "./types";
import { useAgentProfileEdits } from "./useAgentProfileEdits";

type KnownAgents = Readonly<{ avatar: AgentAvatar; alreadyAdded: boolean }>;

type RejectionOutcome = "sent" | "refused" | "unsent";

const isSameAgent = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function readKnownAgents(
  request: AgentLinkRequest,
  { profiles, unreadable }: AgentProfileList,
): KnownAgents {
  const isRequested = (agentPubkey: string | undefined) =>
    agentPubkey !== undefined && isSameAgent(agentPubkey, request.publicKey);
  const others = profiles.filter(({ agentPubkey }) => !isRequested(agentPubkey));
  const taken = others.flatMap(({ profile }) => parseAgentIconRef(profile.iconRef) ?? []);
  const isAdded = others.length < profiles.length || unreadable.some(({ id }) => isRequested(id));
  return { avatar: pickAgentAvatar(taken), alreadyAdded: !request.recovery && isAdded };
}

const hasExpired = (request: AgentLinkRequest) => Date.parse(request.expiresAt) <= Date.now();

const errorName = (error: unknown) => (error instanceof Error ? error.name : "");

function deviceStepProblem(error: unknown): EnrollmentProblem | undefined {
  const name = errorName(error);
  if (name === "AgentLedgerSyncRequiredError") return undefined;
  if (name === "UserRefusedOnDevice") return { kind: "declined" };
  if (name === "AgentRequestExpiredError") return { kind: "failed", reason: "expired" };
  if (name === "AgentRecoveryTrustchainMismatchError") {
    return { kind: "failed", reason: "otherTrustchain" };
  }
  return { kind: "failed", reason: "unknown" };
}

function startedOrNone(
  start: () => AgentEnrollmentSteps | undefined,
): AgentEnrollmentSteps | undefined {
  try {
    return start();
  } catch {
    return undefined;
  }
}

async function sendRejection(enrollment: AgentEnrollmentSteps): Promise<RejectionOutcome> {
  try {
    await enrollment.reject();
    return "sent";
  } catch (error) {
    return errorName(error) === "AgentEnrollmentCommittedError" ? "refused" : "unsent";
  }
}

export function useAgentEnrollmentViewModel({
  search,
  port,
  onDone,
  onClose,
  onOpenAgent,
}: AgentEnrollmentProps): AgentEnrollmentViewProps {
  const [validation, setValidation] = useState(() => port.validateLink(search));
  const request = validation.status === "valid" ? validation.request : undefined;
  const [openedAt] = useState(Date.now);
  const { data, fulfilledTimeStamp, isLoading, isFetching, refetch } = useGetAgentProfilesQuery(
    undefined,
    { skip: !request || !port.canListAgents, refetchOnMountOrArgChange: true },
  );
  const isFetchedSinceOpened = fulfilledTimeStamp !== undefined && fulfilledTimeStamp >= openedAt;
  const [knownAgents, setKnownAgents] = useState<KnownAgents>();
  const [step, setStep] = useState<EnrollmentStep>("review");
  const [problem, setProblem] = useState<EnrollmentProblem>();
  const [commit, setCommit] = useState<EnrollmentCommit>("none");
  const [delivery, setDelivery] = useState<EnrollmentDelivery>();
  const [isAgentIdInfoOpen, setIsAgentIdInfoOpen] = useState(false);
  const profileEdits = useAgentProfileEdits();
  const { edits } = profileEdits;
  const steps = useRef<AgentEnrollmentSteps | undefined>(undefined);
  const mounted = useRef(true);

  if (request && !knownAgents && !port.canListAgents) {
    setKnownAgents({ avatar: pickAgentAvatar([]), alreadyAdded: false });
  }
  if (request && !knownAgents && data && isFetchedSinceOpened && !isFetching) {
    setKnownAgents(readKnownAgents(request, data));
  }

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      steps.current?.close();
    };
  }, []);

  const stepsFor = useCallback(
    (enrollmentRequest: AgentLinkRequest) => {
      steps.current ??= port.startEnrollment?.(enrollmentRequest);
      return steps.current;
    },
    [port],
  );

  const failApproval = useCallback((approvalProblem: EnrollmentProblem | undefined) => {
    if (!mounted.current) return;
    setStep("review");
    setProblem(approvalProblem);
  }, []);

  const deliver = useCallback(async () => {
    const enrollment = request && steps.current;
    if (!enrollment) return;
    if (hasExpired(request)) {
      setDelivery("expired");
      return;
    }
    setDelivery("delivering");
    try {
      await enrollment.deliver();
    } catch {
      if (mounted.current) setDelivery(hasExpired(request) ? "expired" : "failed");
      return;
    }
    if (!mounted.current) return;
    setDelivery("delivered");
    if (port.canListAgents) void refetch();
  }, [port.canListAgents, refetch, request]);

  const runDeviceApproval = useCallback(
    async (enrollment: AgentEnrollmentSteps): Promise<boolean> => {
      setStep("connecting");
      try {
        await enrollment.connect();
      } catch {
        failApproval(
          request && hasExpired(request)
            ? { kind: "failed", reason: "expired" }
            : { kind: "unreachable" },
        );
        return false;
      }
      if (!mounted.current) return false;
      setStep("device");
      try {
        await enrollment.runDeviceSteps();
      } catch (error) {
        failApproval(deviceStepProblem(error));
        return false;
      }
      if (!mounted.current) return false;
      setCommit("known");
      return true;
    },
    [failApproval, request],
  );

  const saveProfileThenDeliver = useCallback(
    async (enrollment: AgentEnrollmentSteps) => {
      setStep("saving");
      try {
        await enrollment.saveProfile({
          ...(knownAgents && { iconRef: formatAgentIconRef(knownAgents.avatar) }),
          ...edits,
        });
      } catch {
        failApproval({ kind: "profile" });
        return;
      }
      if (!mounted.current) return;
      setStep("review");
      await deliver();
    },
    [deliver, edits, failApproval, knownAgents],
  );

  const approve = useCallback(async () => {
    if (!request) return;
    let enrollment: AgentEnrollmentSteps | undefined;
    try {
      enrollment = stepsFor(request);
    } catch {
      failApproval({ kind: "failed", reason: hasExpired(request) ? "expired" : "unknown" });
      return;
    }
    if (!enrollment) return;
    setProblem(undefined);
    const approved = commit === "known" || (await runDeviceApproval(enrollment));
    if (approved) await saveProfileThenDeliver(enrollment);
  }, [commit, failApproval, request, runDeviceApproval, saveProfileThenDeliver, stepsFor]);

  const reject = useCallback(async () => {
    const enrollment = request && startedOrNone(() => stepsFor(request));
    if (enrollment) {
      setStep("rejecting");
      const outcome = await sendRejection(enrollment);
      if (outcome === "refused") {
        setCommit(current => (current === "known" ? current : "possible"));
        failApproval({ kind: "rejectRefused" });
        return;
      }
    }
    if (mounted.current) onDone();
  }, [failApproval, onDone, request, stepsFor]);

  if (validation.status === "invalid") {
    return {
      status: "invalid",
      reason: validation.reason,
      recovery: validation.recovery,
      onRetry: () => setValidation(port.validateLink(search)),
      onClose,
    };
  }
  if (!knownAgents) {
    if (isLoading || isFetching) return { status: "loading" };
    return { status: "error", onRetry: () => void refetch() };
  }

  const { publicKey, source } = validation.request;
  const name = edits.name ?? validation.request.name;
  const description = edits.description ?? validation.request.description;
  const agentPubkey = AgentPubkeySchema.safeParse(publicKey);
  const openAgent = () => (agentPubkey.success ? onOpenAgent(agentPubkey.data, name) : onDone());
  const recovery = validation.request.recovery === true;
  if (delivery) {
    return {
      status: "delivery",
      delivery,
      recovery,
      onRetry: () => void deliver(),
      onOpenAgent: openAgent,
    };
  }
  if (knownAgents.alreadyAdded) {
    return { status: "alreadyAdded", name, onOpenAgent: openAgent, onClose };
  }
  return {
    status: "review",
    agent: {
      name,
      description,
      isNameWrittenByAgent: edits.name === undefined,
      isDescriptionWrittenByAgent: edits.description === undefined,
      agentId: formatAgentId(publicKey),
      sourceLabel: agentSourceLabel(source),
      source,
      avatar: knownAgents.avatar,
    },
    recovery,
    step,
    commit,
    problem,
    canApprove: port.startEnrollment !== undefined,
    profileSheet: profileEdits.sheet,
    onEditName: () => profileEdits.startEdit("name", name),
    onEditDescription: () => profileEdits.startEdit("description", description),
    isAgentIdInfoOpen,
    onShowAgentIdInfo: () => setIsAgentIdInfoOpen(true),
    onHideAgentIdInfo: () => setIsAgentIdInfoOpen(false),
    onApprove: () => void approve(),
    onReject: () => void reject(),
    onContinue: () => void deliver(),
    onDismissProblem: () =>
      setProblem(current => (current?.kind === "declined" ? undefined : current)),
  };
}
