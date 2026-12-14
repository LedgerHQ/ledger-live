import BigNumber from "bignumber.js";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { signEvmTransactionOnSession } from "@ledgerhq/live-common/intents/agentIntentSign";
import type { AgentIntentSigning } from "LLM/features/AgentIntent/utils/agentIntentSigning";

const toBareLowercaseHex = (address: string) => address.replace(/^0x/i, "").toLowerCase();

const agentIntentSigning: AgentIntentSigning = {
  signer: { family: "evm", signTransaction: signEvmTransactionOnSession },
  isSender: (address, sender) => toBareLowercaseHex(address) === toBareLowercaseHex(sender),
  contractCallTransaction: async (account, { to, data }) => {
    const bridge = await getAccountBridge(account);
    return bridge.updateTransaction(bridge.createTransaction(account), {
      recipient: to,
      amount: new BigNumber(0),
      data: Buffer.from(data.slice(2), "hex"),
    });
  },
};

export default agentIntentSigning;
