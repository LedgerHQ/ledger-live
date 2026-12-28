import { useCallback, useMemo, useState } from "react";
import { useDeleteAgentProfileMutation } from "@domain/api-agent-intent";
import type { AgentPubkey } from "@domain/entity-agent-intent";
import type { AgentRemovalStage, AgentRemovalViewModel } from "./AgentRemoval.types";
import {
  createAgentRemovalController,
  type AgentRemovalController,
} from "../../model/agentRemovalController";
import {
  ACCESS_STEP,
  progressOnReopen,
  type AgentRemovalProgress,
} from "../../model/agentRemovalProgress";
import type { AgentRemovalPorts } from "../../model/ports";

type StageActions = Readonly<{
  removeAccess: (withoutAccountAccess: boolean) => void;
  confirmNoAccountAccess: (confirmed: boolean) => void;
  deleteProfile: (accountAccessRemoved: boolean) => void;
}>;

function stageOf(progress: AgentRemovalProgress, actions: StageActions): AgentRemovalStage {
  switch (progress.step) {
    case "access":
      return { step: "access", onRemoveAccess: () => actions.removeAccess(false) };
    case "account-access-unknown":
      return {
        step: "account-access-unknown",
        confirmed: progress.confirmed,
        onConfirmedChange: actions.confirmNoAccountAccess,
        onRemoveAccess: () => actions.removeAccess(true),
      };
    case "removing-access":
      return { step: "removing-access" };
    case "access-rejected":
    case "access-failed":
      return {
        step: progress.step,
        onRetry: () => actions.removeAccess(progress.withoutAccountAccess),
      };
    case "finish":
      return {
        step: "finish",
        accountAccessRemoved: progress.accountAccessRemoved,
        onFinish: () => actions.deleteProfile(progress.accountAccessRemoved),
      };
    case "profile-failed":
      return {
        step: "profile-failed",
        onRetry: () => actions.deleteProfile(progress.accountAccessRemoved),
      };
    case "deleting-profile":
    case "removed":
      return { step: "deleting-profile" };
  }
}

function useAgentRemovalController(
  agentPubkey: AgentPubkey,
  ports: AgentRemovalPorts | undefined,
): AgentRemovalController | undefined {
  const [deleteAgentProfile] = useDeleteAgentProfileMutation();
  const removeAgentAccess = ports?.removeAgentAccess;
  return useMemo(
    () =>
      removeAgentAccess
        ? createAgentRemovalController({
            agentPubkey,
            removeAgentAccess,
            deleteAgentProfile: pubkey => deleteAgentProfile(pubkey).unwrap(),
          })
        : undefined,
    [agentPubkey, removeAgentAccess, deleteAgentProfile],
  );
}

export function useAgentRemovalViewModel({
  agentPubkey,
  name,
  removal,
}: Readonly<{
  agentPubkey: AgentPubkey;
  name: string;
  removal: AgentRemovalPorts | undefined;
}>): AgentRemovalViewModel {
  const controller = useAgentRemovalController(agentPubkey, removal);
  const onRemoved = removal?.onRemoved;
  const [isOpen, setIsOpen] = useState(false);
  const [progress, setProgress] = useState<AgentRemovalProgress>(ACCESS_STEP);

  const onRemove = useCallback(() => {
    setProgress(progressOnReopen);
    setIsOpen(true);
  }, []);
  const onClose = useCallback(() => setIsOpen(false), []);

  const actions = useMemo<StageActions | undefined>(() => {
    if (!controller) return undefined;
    const removeAccess = async (withoutAccountAccess: boolean) => {
      setProgress({ step: "removing-access" });
      setProgress(await controller.removeAccess(withoutAccountAccess));
    };
    const deleteProfile = async (accountAccessRemoved: boolean) => {
      setProgress({ step: "deleting-profile", accountAccessRemoved });
      const next = await controller.deleteProfile(accountAccessRemoved);
      if (next.step !== "removed") {
        setProgress(next);
        return;
      }
      setIsOpen(false);
      setProgress(ACCESS_STEP);
      onRemoved?.();
    };
    return {
      removeAccess: withoutAccountAccess => void removeAccess(withoutAccountAccess),
      confirmNoAccountAccess: confirmed =>
        setProgress({ step: "account-access-unknown", confirmed }),
      deleteProfile: accountAccessRemoved => void deleteProfile(accountAccessRemoved),
    };
  }, [controller, onRemoved]);

  if (!actions) return {};

  return {
    onRemove,
    sheet: { isOpen, name, stage: stageOf(progress, actions), onClose },
  };
}
