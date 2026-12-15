import { signEvmTransactionOnSession } from "@ledgerhq/live-common/intents/agentIntentSign";
import type { AgentIntentSigning } from "LLM/features/AgentIntent/utils/agentIntentSigning";

const toBareLowercaseHex = (address: string) => address.replace(/^0x/i, "").toLowerCase();

const agentIntentSigning: AgentIntentSigning = {
  signer: { family: "evm", signTransaction: signEvmTransactionOnSession },
  isSender: (address, sender) => toBareLowercaseHex(address) === toBareLowercaseHex(sender),
};

export default agentIntentSigning;
