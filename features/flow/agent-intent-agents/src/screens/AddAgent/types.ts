export type AddAgentProps = Readonly<{
  isOpen: boolean;
  onClose: () => void;
  agentAppUrl: string;
  /** Resolves to whether the prompt was copied. */
  onCopyPrompt: (prompt: string) => Promise<boolean>;
}>;

export type AddAgentViewProps = Readonly<{
  isOpen: boolean;
  onClose: () => void;
  prompt: string;
  onCopyPrompt: () => void;
}>;
