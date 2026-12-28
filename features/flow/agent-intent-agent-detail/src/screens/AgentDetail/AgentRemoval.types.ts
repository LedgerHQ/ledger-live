export type AgentRemovalStage =
  | Readonly<{ step: "access"; onRemoveAccess: () => void }>
  | Readonly<{
      step: "account-access-unknown";
      confirmed: boolean;
      onConfirmedChange: (confirmed: boolean) => void;
      onRemoveAccess: () => void;
    }>
  | Readonly<{ step: "removing-access" }>
  | Readonly<{ step: "access-rejected" | "access-failed"; onRetry: () => void }>
  | Readonly<{ step: "finish"; accountAccessRemoved: boolean; onFinish: () => void }>
  | Readonly<{ step: "deleting-profile" }>
  | Readonly<{ step: "profile-failed"; onRetry: () => void }>;

export type AgentRemovalSheetProps = Readonly<{
  isOpen: boolean;
  name: string;
  stage: AgentRemovalStage;
  onClose: () => void;
}>;

export type AgentRemovalViewModel = Readonly<{
  onRemove?: () => void;
  sheet?: AgentRemovalSheetProps;
}>;
