export type AddAgentProps = Readonly<{
  agentAppUrl: string;
  onCopyPrompt: (prompt: string) => void;
  onHowItWorks: () => void;
}>;
