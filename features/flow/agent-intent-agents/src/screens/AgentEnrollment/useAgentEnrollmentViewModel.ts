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
  pickAnotherAgentAvatar,
} from "@features/platform-agent-intent";
import type {
  AgentDeviceStepsOutcome,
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

/**
 * `newAvatar` is the image to save, which the user can redraw; a recovered agent with a readable
 * saved image has none and keeps that one. `taken` holds the other agents' images.
 */
type KnownAgents = Readonly<{
  avatar: AgentAvatar;
  newAvatar: AgentAvatar | undefined;
  taken: readonly AgentAvatar[];
  alreadyAdded: boolean;
}>;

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
  const saved = request.recovery
    ? parseAgentIconRef(
        profiles.find(({ agentPubkey }) => isRequested(agentPubkey))?.profile.iconRef,
      )
    : undefined;
  const alreadyAdded = !request.recovery && isAdded;
  if (saved) return { avatar: saved, newAvatar: undefined, taken, alreadyAdded };
  const newAvatar = pickAgentAvatar(taken);
  return { avatar: newAvatar, newAvatar, taken, alreadyAdded };
}

const hasExpired = (request: AgentLinkRequest) => Date.parse(request.expiresAt) <= Date.now();

const errorName = (error: unknown) => (error instanceof Error ? error.name : "");

function deviceStepProblem(error: unknown): EnrollmentProblem {
  const name = errorName(error);
  if (name === "UserRefusedOnDevice") return { kind: "declined" };
  if (name === "AgentRequestExpiredError") return { kind: "failed", reason: "expired" };
  if (name === "AgentRecoveryTrustchainMismatchError") {
    return { kind: "failed", reason: "otherTrustchain" };
  }
  if (name === "AgentNameUnsupportedError") return { kind: "failed", reason: "name" };
  return { kind: "failed", reason: "unknown" };
}

// These failures come before any device write, so the device can't hold the name yet.
const isRefusedBeforeWrite = (problem: EnrollmentProblem) =>
  problem.kind === "declined" ||
  (problem.kind === "failed" &&
    (problem.reason === "name" || problem.reason === "otherTrustchain"));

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
    { skip: !request, refetchOnMountOrArgChange: true },
  );
  const isFetchedSinceOpened = fulfilledTimeStamp !== undefined && fulfilledTimeStamp >= openedAt;
  const [knownAgents, setKnownAgents] = useState<KnownAgents>();
  const [step, setStep] = useState<EnrollmentStep>("review");
  const [problem, setProblem] = useState<EnrollmentProblem>();
  const [commit, setCommit] = useState<EnrollmentCommit>("none");
  const [deviceMayHoldName, setDeviceMayHoldName] = useState(false);
  const [delivery, setDelivery] = useState<EnrollmentDelivery>();
  const [isAgentIdInfoOpen, setIsAgentIdInfoOpen] = useState(false);
  const profileEdits = useAgentProfileEdits();
  const { edits, adoptDeviceName } = profileEdits;
  // The user can only redraw an image the profile doesn't have yet (`newAvatar`).
  const newAvatar = profileEdits.avatar ?? knownAgents?.newAvatar;
  const avatar = newAvatar ?? knownAgents?.avatar;
  const steps = useRef<AgentEnrollmentSteps | undefined>(undefined);
  const mounted = useRef(true);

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

  const failApproval = useCallback((approvalProblem: EnrollmentProblem) => {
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
    void refetch();
  }, [refetch, request]);

  const runDeviceApproval = useCallback(
    async (enrollment: AgentEnrollmentSteps, name: string): Promise<boolean> => {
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
      let outcome: AgentDeviceStepsOutcome;
      try {
        outcome = await enrollment.runDeviceSteps({ name });
      } catch (error) {
        const stepProblem = deviceStepProblem(error);
        if (mounted.current && !isRefusedBeforeWrite(stepProblem)) setDeviceMayHoldName(true);
        failApproval(stepProblem);
        return false;
      }
      if (!mounted.current) return false;
      adoptDeviceName(outcome.name);
      setCommit("known");
      return true;
    },
    [adoptDeviceName, failApproval, request],
  );

  const saveProfileThenDeliver = useCallback(
    async (enrollment: AgentEnrollmentSteps) => {
      setStep("saving");
      try {
        await enrollment.saveProfile({
          ...(newAvatar && { iconRef: formatAgentIconRef(newAvatar) }),
          ...(edits.description !== undefined && { description: edits.description }),
        });
      } catch (error) {
        failApproval(
          errorName(error) === "AgentDescriptionUnsupportedError"
            ? { kind: "failed", reason: "description" }
            : { kind: "profile" },
        );
        return;
      }
      if (!mounted.current) return;
      setStep("review");
      await deliver();
    },
    [deliver, edits.description, failApproval, newAvatar],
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
    const approved =
      commit === "known" || (await runDeviceApproval(enrollment, edits.name ?? request.name));
    if (approved) await saveProfileThenDeliver(enrollment);
  }, [
    commit,
    edits.name,
    failApproval,
    request,
    runDeviceApproval,
    saveProfileThenDeliver,
    stepsFor,
  ]);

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
      avatar,
    },
    recovery,
    step,
    commit,
    problem,
    canApprove: port.startEnrollment !== undefined,
    canEditName: commit === "none" && !deviceMayHoldName,
    profileSheet: profileEdits.sheet && {
      ...profileEdits.sheet,
      onSave: () => {
        profileEdits.sheet?.onSave();
        // The refusal was about the name just replaced.
        if (problem?.kind === "failed" && problem.reason === profileEdits.sheet?.field) {
          setProblem(undefined);
        }
      },
    },
    onEditName: () =>
      profileEdits.startEdit(
        "name",
        name,
        newAvatar && {
          avatar: newAvatar,
          pickAnother: (shown, current) =>
            pickAnotherAgentAvatar(knownAgents.taken, shown, current),
        },
      ),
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
