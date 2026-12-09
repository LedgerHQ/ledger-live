import { useCallback, useState } from "react";
import { useDeleteAgentProfileMutation } from "@domain/api-agent-intent";
import type { AgentPubkey } from "@domain/entity-agent-intent";

export type AgentAccessRemovalInput = Readonly<{
  agentPublicKey: string;
  withoutAccountAccess?: boolean;
}>;

export type AgentAccessRemovalResult = Readonly<{
  accountAccessRemoved: boolean;
  closedPaths: readonly string[];
}>;

export type RemoveAgentAccess = (
  input: AgentAccessRemovalInput,
) => Promise<AgentAccessRemovalResult>;

export type AgentRemovalStage =
  | Readonly<{ step: "access"; onRemoveAccess: () => void }>
  | Readonly<{
      step: "account-access-unknown";
      confirmed: boolean;
      onConfirmedChange: (confirmed: boolean) => void;
      onRemoveAccess: () => void;
    }>
  | Readonly<{ step: "removing-access" }>
  | Readonly<{ step: "access-failed"; onRetry: () => void }>
  | Readonly<{ step: "finish"; accountAccessRemoved: boolean; onFinish: () => void }>
  | Readonly<{ step: "deleting-profile" }>
  | Readonly<{ step: "profile-failed"; onRetry: () => void }>;

export type AgentRemovalSheet = Readonly<{
  isOpen: boolean;
  name: string;
  stage: AgentRemovalStage;
  onClose: () => void;
}>;

type Progress =
  | Readonly<{ step: "access" }>
  | Readonly<{ step: "account-access-unknown"; confirmed: boolean }>
  | Readonly<{ step: "removing-access" }>
  | Readonly<{ step: "access-failed"; withoutAccountAccess: boolean }>
  | Readonly<{
      step: "finish" | "deleting-profile" | "profile-failed";
      accountAccessRemoved: boolean;
    }>;

const ACCESS_STEP: Progress = { step: "access" };

function isAccountAccessUnreadable(error: unknown): boolean {
  return error instanceof Error && error.name === "AgentApp16AccessError";
}

function hasRemovedAccess(progress: Progress): boolean {
  return "accountAccessRemoved" in progress;
}

export function useAgentIntentAgentRemoval({
  agentPubkey,
  name,
  removeAgentAccess,
  onRemoved,
}: Readonly<{
  agentPubkey: AgentPubkey;
  name: string;
  removeAgentAccess: RemoveAgentAccess | undefined;
  onRemoved: () => void;
}>): Readonly<{ onRemove?: () => void; sheet?: AgentRemovalSheet }> {
  const [deleteAgentProfile] = useDeleteAgentProfileMutation();
  const [isOpen, setIsOpen] = useState(false);
  const [progress, setProgress] = useState<Progress>(ACCESS_STEP);

  const onRemove = useCallback(() => {
    setProgress(current => (hasRemovedAccess(current) ? current : ACCESS_STEP));
    setIsOpen(true);
  }, []);
  const onClose = useCallback(() => setIsOpen(false), []);

  const removeAccess = useCallback(
    async (withoutAccountAccess: boolean) => {
      if (!removeAgentAccess) return;
      setProgress({ step: "removing-access" });
      try {
        const { accountAccessRemoved } = await removeAgentAccess({
          agentPublicKey: agentPubkey,
          withoutAccountAccess,
        });
        setProgress({ step: "finish", accountAccessRemoved });
      } catch (error) {
        setProgress(
          isAccountAccessUnreadable(error) && !withoutAccountAccess
            ? { step: "account-access-unknown", confirmed: false }
            : { step: "access-failed", withoutAccountAccess },
        );
      }
    },
    [agentPubkey, removeAgentAccess],
  );

  const deleteProfile = useCallback(
    async (accountAccessRemoved: boolean) => {
      setProgress({ step: "deleting-profile", accountAccessRemoved });
      try {
        await deleteAgentProfile(agentPubkey).unwrap();
      } catch {
        setProgress({ step: "profile-failed", accountAccessRemoved });
        return;
      }
      setIsOpen(false);
      setProgress(ACCESS_STEP);
      onRemoved();
    },
    [agentPubkey, deleteAgentProfile, onRemoved],
  );

  function stageOf(current: Progress): AgentRemovalStage {
    switch (current.step) {
      case "access":
        return { step: "access", onRemoveAccess: () => void removeAccess(false) };
      case "account-access-unknown":
        return {
          step: "account-access-unknown",
          confirmed: current.confirmed,
          onConfirmedChange: confirmed =>
            setProgress({ step: "account-access-unknown", confirmed }),
          onRemoveAccess: () => void removeAccess(true),
        };
      case "removing-access":
      case "deleting-profile":
        return { step: current.step };
      case "access-failed":
        return {
          step: "access-failed",
          onRetry: () => void removeAccess(current.withoutAccountAccess),
        };
      case "finish":
        return {
          step: "finish",
          accountAccessRemoved: current.accountAccessRemoved,
          onFinish: () => void deleteProfile(current.accountAccessRemoved),
        };
      case "profile-failed":
        return {
          step: "profile-failed",
          onRetry: () => void deleteProfile(current.accountAccessRemoved),
        };
    }
  }

  if (!removeAgentAccess) return {};

  return {
    onRemove,
    sheet: { isOpen, name, stage: stageOf(progress), onClose },
  };
}
