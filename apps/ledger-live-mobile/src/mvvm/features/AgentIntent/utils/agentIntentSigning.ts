import type { AgentIntentTransactionSigner } from "@features/platform-intent-agent-intent-sign";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import type { Account } from "@ledgerhq/types-live";
import agentIntentSigningByFamily from "~/generated/agentIntentSigning";

export type ContractCall = Readonly<{ to: string; data: string }>;

export type AgentIntentSigning = Readonly<{
  signer: AgentIntentTransactionSigner;
  isSender: (address: string, sender: string) => boolean;
  contractCallTransaction?: (account: Account, call: ContractCall) => Promise<Transaction>;
}>;

const isAgentIntentSigningFamily = (
  family: string,
): family is keyof typeof agentIntentSigningByFamily =>
  Object.hasOwn(agentIntentSigningByFamily, family);

export const getAgentIntentSigning = (family: string): AgentIntentSigning | undefined =>
  isAgentIntentSigningFamily(family) ? agentIntentSigningByFamily[family] : undefined;
