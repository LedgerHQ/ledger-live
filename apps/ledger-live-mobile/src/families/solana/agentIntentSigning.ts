import { signSolanaTransactionOnSession } from "@ledgerhq/live-common/intents/agentIntentSign";
import type { AgentIntentSigning } from "LLM/features/AgentIntent/utils/agentIntentSigning";

const agentIntentSigning: AgentIntentSigning = {
  signer: { family: "solana", signTransaction: signSolanaTransactionOnSession },
  isSender: (address, sender) => address === sender,
};

export default agentIntentSigning;
