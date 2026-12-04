import type { AgentIntentTransactionSigner } from "@features/platform-intent-agent-intent-sign";
import agentIntentSigningByFamily from "~/generated/agentIntentSigning";

export type AgentIntentSigning = Readonly<{
  signer: AgentIntentTransactionSigner;
  isSender: (address: string, sender: string) => boolean;
}>;

const isAgentIntentSigningFamily = (
  family: string,
): family is keyof typeof agentIntentSigningByFamily =>
  Object.hasOwn(agentIntentSigningByFamily, family);

export const getAgentIntentSigning = (family: string): AgentIntentSigning | undefined =>
  isAgentIntentSigningFamily(family) ? agentIntentSigningByFamily[family] : undefined;
