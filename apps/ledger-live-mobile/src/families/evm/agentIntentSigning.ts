import { signEvmTransactionOnSession } from "@ledgerhq/live-common/intents/agentIntentSign";
import type { AgentIntentSigning } from "LLM/features/AgentIntent/utils/agentIntentSigning";

const agentIntentSigning: AgentIntentSigning = {
  signer: { family: "evm", signTransaction: signEvmTransactionOnSession },
  isSender: (address, sender) => address.toLowerCase() === sender.toLowerCase(),
};

export default agentIntentSigning;
